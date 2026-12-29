import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export interface CatalogueItem {
  id: string;
  name_ar: string;
  name_en: string;
  image_path: string | null;
  /** Halalas by service id. A missing service is not offered. */
  prices: Record<string, number>;
}
export interface Service {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  turnaround_hours: number | null;
}
export interface Catalogue {
  priceListId: string;
  deliveryFee: number;
  services: Service[];
  items: CatalogueItem[];
}

/** Active services and items with today's prices. Null when nothing is published. */
export const getCatalogue = cache(async (): Promise<Catalogue | null> => {
  const supabase = await createClient();
  // The owner can also read drafts and old lists, so take the newest one in force.
  const list = await supabase
    .from("price_lists").select("id, delivery_fee_halalas")
    .not("published_at", "is", null).lte("effective_from", new Date().toISOString())
    .order("effective_from", { ascending: false }).order("published_at", { ascending: false })
    .limit(1).maybeSingle();
  if (list.error) throw new Error("catalogue_unavailable");
  if (!list.data) return null;

  const [services, items, entries] = await Promise.all([
    supabase.from("services").select("id, code, name_ar, name_en, turnaround_hours").eq("active", true).order("sort_order"),
    supabase.from("item_types").select("id, name_ar, name_en, image_path").eq("active", true).order("sort_order"),
    supabase.from("price_list_entries").select("service_id, item_type_id, price_halalas").eq("price_list_id", list.data.id),
  ]);
  if (services.error || items.error || entries.error) throw new Error("catalogue_unavailable");

  const prices = new Map<string, Record<string, number>>();
  for (const entry of entries.data) {
    const row = prices.get(entry.item_type_id) ?? {};
    row[entry.service_id] = entry.price_halalas;
    prices.set(entry.item_type_id, row);
  }
  return {
    priceListId: list.data.id,
    deliveryFee: list.data.delivery_fee_halalas,
    services: services.data,
    items: items.data.flatMap((item) => {
      const row = prices.get(item.id);
      return row ? [{ ...item, prices: row }] : [];
    }),
  };
});
