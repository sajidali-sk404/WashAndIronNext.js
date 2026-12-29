import "server-only";
import { createClient } from "@/lib/supabase/server";
import { namesOf } from "../dashboard/queries";

/** Items, including hidden ones, with the prices in force. */
export async function getPriceSettings() {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const [services, items, lists] = await Promise.all([
    supabase.from("services").select("id, name_ar, name_en, active, turnaround_hours, sort_order").order("sort_order"),
    supabase.from("item_types").select("id, name_ar, name_en, image_path, active, sort_order").order("sort_order").order("created_at"),
    supabase.from("price_lists").select("id, delivery_fee_halalas, effective_from, published_at, published_by, price_list_entries(service_id, item_type_id, price_halalas)")
      .not("published_at", "is", null).order("effective_from", { ascending: false }).order("published_at", { ascending: false }).limit(20),
  ]);
  if (services.error || items.error || lists.error) throw new Error("settings_unavailable");
  const current = lists.data.find((l) => l.effective_from <= now) ?? null;
  return { services: services.data, items: items.data, lists: lists.data, current, names: await namesOf(lists.data.map((l) => l.published_by)) };
}
export type PriceSettings = Awaited<ReturnType<typeof getPriceSettings>>;
type PriceList = PriceSettings["lists"][number];

export interface PriceChange { itemId: string; serviceId: string; before: number | null; after: number | null }

/** What one published list changed compared with the one before it. */
export function priceChanges(after: PriceList, before: PriceList): PriceChange[] {
  const key = (e: { item_type_id: string; service_id: string }) => `${e.item_type_id}|${e.service_id}`;
  const old = new Map(before.price_list_entries.map((e) => [key(e), e.price_halalas]));
  const fresh = new Map(after.price_list_entries.map((e) => [key(e), e.price_halalas]));
  return [...new Set([...old.keys(), ...fresh.keys()])].flatMap((k) => {
    const [itemId, serviceId] = k.split("|");
    const change = { itemId, serviceId, before: old.get(k) ?? null, after: fresh.get(k) ?? null };
    return change.before === change.after ? [] : [change];
  });
}

export async function getPlaces() {
  const supabase = await createClient();
  const [branches, zones, slots] = await Promise.all([
    supabase.from("branches").select("id, name_ar, name_en, active").order("created_at"),
    supabase.from("zones").select("id, name_ar, name_en, active, branch_id, latitude, longitude, radius_m").order("created_at"),
    supabase.from("time_slots").select("id, branch_id, weekday, starts_at, ends_at, capacity, active").order("weekday").order("starts_at"),
  ]);
  if (branches.error || zones.error || slots.error) throw new Error("places_unavailable");
  return { branches: branches.data, zones: zones.data, slots: slots.data };
}

export async function getStaffList() {
  const supabase = await createClient();
  const [staff, branches] = await Promise.all([
    supabase.from("staff_members").select("user_id, role, active, branch_id, profiles(full_name, phone), branches(name_ar, name_en)").order("created_at"),
    supabase.from("branches").select("id, name_ar, name_en").eq("active", true),
  ]);
  if (staff.error || branches.error) throw new Error("staff_unavailable");
  return { staff: staff.data, branches: branches.data };
}
