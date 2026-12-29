"use server";
import { z } from "zod";
import { access } from "@/lib/auth/staff-pages";
import { failure, type Result } from "@/lib/errors";
import { conditionCodes, issueKinds, type IssueKind } from "@/lib/orders";
import { callRpc } from "@/lib/supabase/rpc";

const valid = (...ids: string[]) => ids.every((id) => z.guid().safeParse(id).success);
const steps = {
  receive: "mark_received", list: "start_itemizing", submit: "submit_items",
  takeBack: "request_correction", clean: "start_processing", ready: "mark_ready",
} as const;
export type FloorStep = keyof typeof steps;

export async function moveOrder(orderId: string, step: FloorStep): Promise<Result<unknown>> {
  if (!valid(orderId) || !Object.hasOwn(steps, step)) return failure("invalid_input");
  return callRpc(steps[step], { p_order_id: orderId }, access.floor);
}

const Item = z.object({
  id: z.guid(), orderId: z.guid(), typeId: z.guid(), bagId: z.guid().nullable(),
  conditions: z.array(z.enum(conditionCodes)), note: z.string().trim().max(500), countOnly: z.boolean(),
});
export async function saveItem(input: z.input<typeof Item>): Promise<Result<unknown>> {
  const item = Item.safeParse(input);
  if (!item.success) return failure("invalid_input");
  const i = item.data;
  return callRpc("upsert_item", {
    p_item_id: i.id, p_order_id: i.orderId, p_item_type_id: i.typeId, p_conditions: i.conditions,
    p_condition_note: i.note || undefined, p_bag_id: i.bagId ?? undefined, p_count_only: i.countOnly,
  }, access.floor);
}

export async function removeItem(itemId: string): Promise<Result<unknown>> {
  if (!valid(itemId)) return failure("invalid_input");
  return callRpc("remove_item", { p_item_id: itemId }, access.floor);
}

export async function registerPhoto(photoId: string, itemId: string): Promise<Result<unknown>> {
  if (!valid(photoId, itemId)) return failure("invalid_input");
  return callRpc("register_item_photo", { p_photo_id: photoId, p_item_id: itemId }, ["laundry_staff"]);
}

export async function reportIssue(id: string, itemId: string, kind: IssueKind, note: string): Promise<Result<unknown>> {
  if (!valid(id, itemId) || !issueKinds.includes(kind)) return failure("invalid_input");
  return callRpc("report_issue", { p_issue_id: id, p_item_id: itemId, p_kind: kind, p_note: note.trim().slice(0, 500) || undefined }, access.floor);
}

export async function registerIssuePhoto(photoId: string, issueId: string): Promise<Result<unknown>> {
  if (!valid(photoId, issueId)) return failure("invalid_input");
  return callRpc("register_issue_photo", { p_photo_id: photoId, p_issue_id: issueId }, access.floor);
}

export async function itemFound(issueId: string): Promise<Result<unknown>> {
  if (!valid(issueId)) return failure("invalid_input");
  return callRpc("resolve_issue", { p_issue_id: issueId }, access.floor);
}
