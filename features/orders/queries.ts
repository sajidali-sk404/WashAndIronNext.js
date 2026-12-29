import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { latestPhotos } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

const minutes = (n: number) => n * 60;

/** Short-lived links for private photos, by storage path. */
export async function signPhotos(bucket: "item-photos" | "issue-photos", paths: string[]): Promise<Map<string, string>> {
  if (!paths.length) return new Map();
  const supabase = await createClient();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(paths, minutes(10));
  return new Map((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
}

export async function getMyOrders(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("id, order_number, status, pickup_date, total_halalas, business, services(name_ar, name_en), item_issues(decision)")
    .eq("customer_id", userId).order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error("orders_unavailable");
  return data;
}

/** One order with everything the caller may see. Row Level Security leaves out the rest. */
export const getOrder = cache(async (id: string) => {
  if (!z.guid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(`*, services(name_ar, name_en), time_slots(starts_at, ends_at), branches(name_ar, name_en),
      order_items(*, item_types(name_ar, name_en, image_path), item_photos(id, view_no, version, storage_path), item_issues(*)),
      confirmations(revision, created_at), order_events(seq, to_status, note, created_at, actor_id),
      payments(id, method, status, amount_halalas, paid_at), refunds(id, amount_halalas, status, payments(method)),
      complaints(id, message, response, closed_at, created_at), invoices(id, kind, status, amount_halalas),
      rider_jobs(kind, status, rider_id)`)
    .eq("id", id).maybeSingle();
  if (error) throw new Error("order_unavailable");
  if (!data) notFound();

  const rows = data.order_items.filter((i) => !i.removed_at).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const [photoLinks, issueLinks] = await Promise.all([
    signPhotos("item-photos", rows.flatMap((i) => latestPhotos(i.item_photos).map((p) => p.storage_path))),
    signPhotos("issue-photos", rows.flatMap((i) => i.item_issues.flatMap((s) => s.photo_paths))),
  ]);
  const items = rows.map((item) => ({
    ...item,
    photos: latestPhotos(item.item_photos).flatMap((p) => photoLinks.get(p.storage_path) ?? []),
    issues: item.item_issues
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((issue) => ({ ...issue, photos: issue.photo_paths.flatMap((p) => issueLinks.get(p) ?? []) })),
  }));

  const sum = (list: { amount_halalas: number }[]) => list.reduce((total, row) => total + row.amount_halalas, 0);
  const paid = sum(data.payments.filter((p) => p.status === "paid")) - sum(data.refunds.filter((r) => r.status !== "failed"));
  return {
    ...data, items, paid,
    due: data.status === "cancelled" ? 0 : Math.max(0, data.total_halalas - paid),
    events: data.order_events.sort((a, b) => a.seq - b.seq),
  };
});
export type OrderDetail = Awaited<ReturnType<typeof getOrder>>;
export type OrderItem = OrderDetail["items"][number];

/** The address is copied into the order as JSON. */
const Address = z.object({
  district: z.string().nullish(), street: z.string().nullish(), building: z.string().nullish(), notes: z.string().nullish(),
});
export function addressText(address: unknown, separator: string): string {
  const parsed = Address.safeParse(address);
  if (!parsed.success) return "";
  const { district, street, building, notes } = parsed.data;
  return [district, street, building, notes].filter(Boolean).join(separator);
}

/** Opens the pin in the phone's or computer's map. */
export function mapLink(address: unknown): string | null {
  const pin = z.object({ latitude: z.number(), longitude: z.number() }).safeParse(address).data;
  return pin ? `https://www.google.com/maps/search/?api=1&query=${pin.latitude},${pin.longitude}` : null;
}
