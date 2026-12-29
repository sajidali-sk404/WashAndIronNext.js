import "server-only";
import { cache } from "react";
import { z } from "zod";
import { getUserId } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export const getBusiness = cache(async () => {
  const userId = await getUserId();
  if (!userId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations").select("id, name, cr_number, vat_number").eq("owner_id", userId).maybeSingle();
  if (error) throw new Error("business_unavailable");
  return data;
});
export type Business = NonNullable<Awaited<ReturnType<typeof getBusiness>>>;

const Copied = z.object({ name: z.string(), cr_number: z.string(), vat_number: z.string().nullish() });
/** The business details an order was booked with, or null for a personal order. */
export const businessOf = (value: unknown) => Copied.safeParse(value).data ?? null;
