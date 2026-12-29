"use server";
import { z } from "zod";
import { failure, type Result, success } from "@/lib/errors";
import type { Locale } from "@/lib/i18n";
import { callFunction } from "@/lib/supabase/rpc";
import { createClient } from "@/lib/supabase/server";
import type { Point } from "./config";

export interface Place extends Point { title: string; subtitle: string }

const Search = z.object({
  query: z.string().trim().min(2).max(120), lang: z.enum(["ar", "en"]), latitude: z.number(), longitude: z.number(),
});

/** Asked only when the person presses Search: the search service does not allow a request per key. */
export async function searchPlaces(query: string, lang: Locale, near: Point): Promise<Result<Place[]>> {
  const input = Search.safeParse({ query, lang, ...near });
  if (!input.success) return failure("search_short");
  const result = await callFunction<{ places: Place[] }>("places", { action: "search", ...input.data });
  return result.ok ? success(result.data.places) : result;
}

const Pin = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), lang: z.enum(["ar", "en"]) });

/** The served area under a pin, with a guess at the street. A missing guess is typed by hand. */
export async function describePin(point: Point, lang: Locale): Promise<Result<{ zoneId: string | null; district: string; street: string }>> {
  const pin = Pin.safeParse({ ...point, lang });
  if (!pin.success) return failure("invalid_input");
  const { latitude, longitude } = pin.data;
  const supabase = await createClient();
  const [zone, guess] = await Promise.all([
    supabase.rpc("zone_at", { p_latitude: latitude, p_longitude: longitude }),
    callFunction<{ district: string; street: string }>("places", { action: "reverse", ...pin.data }),
  ]);
  if (zone.error) return failure("internal_error");
  return success({ zoneId: zone.data, ...(guess.ok ? guess.data : { district: "", street: "" }) });
}
