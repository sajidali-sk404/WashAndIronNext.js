import type { Database } from "./supabase/database.types";

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type IssueKind = Database["public"]["Enums"]["issue_kind"];

/** Codes stored in order_items.conditions. The rider app uses the same list. */
export const conditionCodes = ["stain", "tear", "missing_button", "faded", "worn"] as const;
export const issueKinds: IssueKind[] = ["stain", "tear", "damage", "missing", "other"];

export const doorSteps: OrderStatus[] = [
  "booked", "rider_assigned", "itemizing", "awaiting_confirmation", "confirmed",
  "received", "processing", "ready", "out_for_delivery", "delivered",
];
export const laundrySteps: OrderStatus[] = [
  "booked", "rider_assigned", "received", "itemizing", "awaiting_confirmation",
  "confirmed", "processing", "ready", "out_for_delivery", "delivered",
];
export const stepsFor = (route: "door" | "laundry" | null) => (route === "laundry" ? laundrySteps : doorSteps);

export const isOpen = (status: OrderStatus) => status !== "delivered" && status !== "cancelled";

export const canCancel = (status: OrderStatus, route: "door" | "laundry" | null) =>
  status === "booked" || status === "rider_assigned" ||
  (route === "door" && (status === "itemizing" || status === "awaiting_confirmation"));

/** The newest version of each view, in view order. */
export function latestPhotos<P extends { view_no: number; version: number }>(photos: P[]): P[] {
  const newest = new Map<number, P>();
  for (const photo of photos) {
    const seen = newest.get(photo.view_no);
    if (!seen || photo.version > seen.version) newest.set(photo.view_no, photo);
  }
  return [...newest.values()].sort((a, b) => a.view_no - b.view_no);
}
