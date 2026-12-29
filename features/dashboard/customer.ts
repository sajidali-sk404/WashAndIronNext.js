import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getCustomer(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("full_name, phone").eq("id", id).maybeSingle();
  return data;
}
