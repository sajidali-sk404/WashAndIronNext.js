"use server";
import { failure, type Result, success } from "@/lib/errors";
import { parsePhone } from "@/lib/format";
import type { OrderStatus } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

export interface Tracked {
  order_number: string;
  status: OrderStatus;
  capture_route: "door" | "laundry" | null;
  pickup_date: string;
  service: { name_ar: string; name_en: string } | null;
  updated_at: string;
}

/** Open to guests. The database checks both values, limits guesses and returns progress only. */
export async function trackOrder(number: string, phoneText: string): Promise<Result<Tracked>> {
  if (typeof number !== "string" || typeof phoneText !== "string" || number.length > 40) return failure("invalid_input");
  const phone = parsePhone(phoneText);
  if (!phone) return failure("bad_phone");
  if (!/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(number)) return failure("bad_order_number");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("track_order", { p_order_number: number, p_phone: phone });
  if (error) return failure("internal_error");
  const { result, ...order } = data as unknown as Tracked & { result: string };
  if (result !== "found") return failure(result === "too_many_tries" ? "too_many_tries" : "order_not_found");
  return success(order);
}
