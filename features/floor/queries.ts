import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { signPhotos } from "../orders/queries";
import { type IssueKind, latestPhotos, type OrderStatus } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

export async function getQueue() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("staff_order_queue");
  if (error) throw new Error("queue_unavailable");
  return data;
}

/** What staff_order_detail returns: never a name, phone number or address. */
interface Detail {
  order_id: string;
  order_number: string;
  status: OrderStatus;
  capture_route: "door" | "laundry" | null;
  service_id: string;
  items_revision: number;
  bags: { id: string; seal_code: string }[];
  items: { id: string; item_type_id: string; bag_id: string | null; conditions: string[]; condition_note: string | null; count_only: boolean; returned_at: string | null }[];
  photos: { id: string; item_id: string; view_no: number; version: number; storage_path: string }[];
  issues: { id: string; item_id: string; kind: IssueKind; note: string | null; photo_paths: string[]; decision: "proceed" | "return" | "found" | null }[];
}

export async function getFloorOrder(id: string) {
  if (!z.guid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const [detail, types, events] = await Promise.all([
    supabase.rpc("staff_order_detail", { p_order_id: id }),
    supabase.from("item_types").select("id, name_ar, name_en, image_path"),
    supabase.from("order_events").select("to_status, note, seq").eq("order_id", id).order("seq", { ascending: false }).limit(1),
  ]);
  if (detail.error?.code === "42501") notFound();
  if (detail.error || types.error) throw new Error("order_unavailable");
  const order = detail.data as unknown as Detail;
  const [links, issueLinks] = await Promise.all([
    signPhotos("item-photos", order.photos.map((p) => p.storage_path)),
    signPhotos("issue-photos", order.issues.flatMap((i) => i.photo_paths)),
  ]);
  return {
    ...order,
    correction: order.status === "itemizing" ? events.data?.[0]?.note ?? null : null,
    items: order.items.map((item) => ({
      ...item,
      type: types.data.find((type) => type.id === item.item_type_id),
      photos: latestPhotos(order.photos.filter((p) => p.item_id === item.id)).flatMap((p) => links.get(p.storage_path) ?? []),
      issues: order.issues.filter((i) => i.item_id === item.id)
        .map((issue) => ({ ...issue, photos: issue.photo_paths.flatMap((p) => issueLinks.get(p) ?? []) })),
    })),
  };
}
export type FloorOrder = Awaited<ReturnType<typeof getFloorOrder>>;
