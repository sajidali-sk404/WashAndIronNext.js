"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { getUserId } from "@/lib/auth/require-role";
import { codeOf, failure, type Result, success } from "@/lib/errors";
import { callRpc } from "@/lib/supabase/rpc";
import { createClient } from "@/lib/supabase/server";

export async function saveName(input: string): Promise<Result> {
  const userId = await getUserId();
  if (!userId) return failure("signed_out");
  const name = z.string().trim().min(1).max(120).safeParse(input);
  if (!name.success) return failure("bad_name");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: name.data }).eq("id", userId);
  if (error) return failure(codeOf(error));
  refresh();
  return success(null);
}

const text = (max: number) => z.string().trim().max(max).transform((v) => v || null);
const AddressInput = z.object({
  id: z.guid(),
  zone_id: z.guid(),
  label: text(60),
  district: z.string().trim().min(1).max(120),
  street: z.string().trim().min(1).max(200),
  building: text(60),
  notes: text(500),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export async function addAddress(input: z.input<typeof AddressInput>): Promise<Result<{ id: string }>> {
  const userId = await getUserId();
  if (!userId) return failure("signed_out");
  const address = AddressInput.safeParse(input);
  if (!address.success) return failure("invalid_input");
  const supabase = await createClient();
  const { error } = await supabase.from("addresses").insert({ ...address.data, customer_id: userId });
  // The id comes from the browser, so a repeated request hits the same row.
  if (error && error.code !== "23505") return failure(codeOf(error));
  refresh();
  return success({ id: address.data.id });
}

export async function removeAddress(id: string): Promise<Result> {
  const userId = await getUserId();
  if (!userId) return failure("signed_out");
  if (!z.guid().safeParse(id).success) return failure("invalid_input");
  const supabase = await createClient();
  const { error } = await supabase
    .from("addresses").update({ deleted_at: new Date().toISOString() }).eq("id", id).eq("customer_id", userId);
  if (error) return failure(codeOf(error));
  refresh();
  return success(null);
}

export async function signOut(): Promise<Result> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  return success(null);
}

export async function deleteAccount(): Promise<Result> {
  const result = await callRpc("delete_account", undefined as never);
  if (!result.ok) return result;
  await signOut();
  return success(null);
}
