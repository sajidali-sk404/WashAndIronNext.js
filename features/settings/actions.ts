"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { hasRole } from "@/lib/auth/require-role";
import { codeOf, failure, type Result, success } from "@/lib/errors";
import { parsePhone } from "@/lib/format";
import { callFunction, callRpc } from "@/lib/supabase/rpc";
import { createClient } from "@/lib/supabase/server";

const Prices = z.object({
  id: z.guid(),
  fee: z.int().min(0).max(100_000),
  /** Null starts now. Dates begin at midnight in Riyadh. */
  startDate: z.iso.date().nullable(),
  entries: z.array(z.object({ service_id: z.guid(), item_type_id: z.guid(), price_halalas: z.int().min(1).max(10_000_000) })).max(2000),
});

/** Saves a draft and publishes it as a new price list. Older lists never change. */
export async function publishPrices(input: z.input<typeof Prices>): Promise<Result<unknown>> {
  const prices = Prices.safeParse(input);
  if (!prices.success) return failure("bad_price");
  const { id, fee, startDate, entries } = prices.data;
  const start = startDate ? new Date(`${startDate}T00:00:00+03:00`) : new Date();
  const saved = await callRpc("save_price_list", {
    p_id: id, p_name: start.toISOString().slice(0, 10), p_delivery_fee_halalas: fee,
    p_effective_from: start.toISOString(), p_entries: entries,
  }, ["owner"]);
  if (!saved.ok) return saved;
  return callRpc("publish_price_list", { p_id: id }, ["owner"]);
}

const name = z.string().trim().min(1).max(80);
const names = { name_ar: name, name_en: name };
const id = z.guid();
const tables = {
  item_types: z.object({ id, ...names, sort_order: z.int().min(0).max(9999), active: z.boolean(),
    image_path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/).nullable() }).partial().required({ id: true }),
  services: z.object({ id, ...names, turnaround_hours: z.int().min(1).max(720), active: z.boolean() }).partial().required({ id: true }),
  branches: z.object({ id, ...names, active: z.boolean() }).partial().required({ id: true }),
  zones: z.object({ id, ...names, branch_id: id, active: z.boolean(), latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180), radius_m: z.int().min(100).max(100_000) }).partial().required({ id: true }),
  time_slots: z.object({ id, branch_id: id, weekday: z.int().min(0).max(6), starts_at: z.iso.time(), ends_at: z.iso.time(),
    capacity: z.int().min(1).max(1000), active: z.boolean() }).partial().required({ id: true }),
};
export type SettingsTable = keyof typeof tables;

/** Adds or changes one row the owner manages. Rows are switched off, never deleted. */
export async function saveSetting(table: SettingsTable, mode: "add" | "change", input: Record<string, unknown>): Promise<Result> {
  if (!Object.hasOwn(tables, table)) return failure("invalid_input");
  if (!(await hasRole("owner"))) return failure("not_allowed");
  const row = tables[table].safeParse(input);
  if (!row.success) return failure("invalid_input");
  const supabase = await createClient();
  const { id: rowId, ...values } = row.data;
  // The table and columns were checked above; the generated types cannot follow a table chosen at run time.
  const query = supabase.from(table);
  const { error } = mode === "add"
    ? await query.insert(row.data as never)
    : await query.update(values as never).eq("id", rowId);
  if (error) return failure(["23502", "23505", "23514"].includes(error.code) ? "invalid_input" : codeOf(error));
  refresh();
  return success(null);
}

const role = z.enum(["rider", "laundry_staff", "dispatcher", "branch_manager", "owner"]);

export async function createStaff(input: { phone: string; full_name: string; role: string; branch_id: string | null }): Promise<Result<unknown>> {
  if (!(await hasRole("owner"))) return failure("not_allowed");
  const phone = parsePhone(input.phone);
  if (!phone) return failure("bad_phone");
  const staff = z.object({ full_name: z.string().trim().min(1).max(120), role, branch_id: id.nullable() }).safeParse(input);
  if (!staff.success) return failure("invalid_input");
  const branch_id = staff.data.role === "owner" ? null : staff.data.branch_id;
  const result = await callFunction("staff-admin", { action: "create", phone, ...staff.data, branch_id });
  if (result.ok) refresh();
  return result;
}

export async function setStaffActive(userId: string, active: boolean): Promise<Result<unknown>> {
  if (!(await hasRole("owner"))) return failure("not_allowed");
  if (!id.safeParse(userId).success || typeof active !== "boolean") return failure("invalid_input");
  const result = await callFunction("staff-admin", { action: "update", user_id: userId, active });
  if (result.ok) refresh();
  return result;
}
