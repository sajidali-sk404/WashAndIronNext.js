import "server-only";
import { cache } from "react";
import { getUserId } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export const getProfile = cache(async () => {
  const userId = await getUserId();
  if (!userId) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name, phone, locale").eq("id", userId).maybeSingle();
  return data;
});

export type Address = Awaited<ReturnType<typeof getAddresses>>[number];

export const getAddresses = cache(async () => {
  const userId = await getUserId();
  if (!userId) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("addresses").select("id, label, district, street, building, notes, zone_id, zones(name_ar, name_en)")
    .eq("customer_id", userId).is("deleted_at", null).order("created_at");
  if (error) throw new Error("addresses_unavailable");
  return data;
});

export const getZones = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("zones").select("id, name_ar, name_en, latitude, longitude, radius_m").eq("active", true).order("name_en");
  if (error) throw new Error("zones_unavailable");
  return data;
});

/** What sign-in still has to ask: Google gives no phone number, and new phone customers have no name. */
export const missingFrom = (profile: { full_name: string | null; phone: string | null } | null) =>
  !profile ? null : !profile.phone ? "phone" as const : !profile.full_name ? "name" as const : null;
