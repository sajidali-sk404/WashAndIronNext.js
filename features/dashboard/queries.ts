import "server-only";
import { latinDigits } from "@/lib/format";
import type { OrderStatus } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

export const pageSize = 25;

const listColumns = `id, order_number, status, capture_route, branch_id, pickup_date, total_halalas, created_at, address, business,
  services(name_ar, name_en), branches(name_ar, name_en), time_slots(starts_at, ends_at),
  profiles!orders_customer_id_fkey(full_name, phone), rider_jobs(kind, status, rider_id), item_issues(decision)`;

export async function listOrders(filter: { status?: OrderStatus; open?: boolean; search?: string; page: number }) {
  const supabase = await createClient();
  let query = supabase.from("orders").select(listColumns).order("created_at", { ascending: false })
    .range(filter.page * pageSize, filter.page * pageSize + pageSize); // one extra row shows whether more exist
  if (filter.status) query = query.eq("status", filter.status);
  else if (filter.open) query = query.not("status", "in", "(delivered,cancelled)");
  const number = latinDigits(filter.search ?? "").replace(/[^\w-]/g, "");
  if (number) query = query.ilike("order_number", `%${number}%`);
  const { data, error } = await query;
  if (error) throw new Error("orders_unavailable");
  return { orders: data.slice(0, pageSize), more: data.length > pageSize };
}
export type ListedOrder = Awaited<ReturnType<typeof listOrders>>["orders"][number];

/** Everything a dispatcher acts on, oldest pickup first. */
export async function dispatchBoard() {
  const supabase = await createClient();
  const [orders, riders, jobs] = await Promise.all([
    supabase.from("orders").select(listColumns).not("status", "in", "(delivered,cancelled)")
      .order("pickup_date").order("created_at").limit(300),
    supabase.from("staff_members").select("user_id, branch_id, profiles(full_name)").eq("role", "rider").eq("active", true),
    supabase.from("rider_jobs").select("rider_id").eq("status", "active"),
  ]);
  if (orders.error || riders.error || jobs.error) throw new Error("dispatch_unavailable");
  return {
    orders: orders.data,
    riders: riders.data.map((r) => ({
      id: r.user_id, branchId: r.branch_id, name: r.profiles?.full_name ?? "",
      jobs: jobs.data.filter((j) => j.rider_id === r.user_id).length,
    })),
  };
}
export type Rider = Awaited<ReturnType<typeof dispatchBoard>>["riders"][number];

/** Names for user ids the caller may see. */
export async function namesOf(ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return new Map();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id, p.full_name ?? ""]));
}

export async function listCustomers(search: string) {
  const supabase = await createClient();
  let query = supabase.from("profiles").select("id, full_name, phone, created_at, orders!orders_customer_id_fkey!inner(count)")
    .order("created_at", { ascending: false }).limit(50);
  // Only letters, digits and spaces reach the filter text.
  const text = latinDigits(search).replace(/[^\p{L}\p{N} ]/gu, "").trim();
  if (text) {
    const digits = text.replace(/\D/g, "").replace(/^0/, "");
    query = digits.length >= 3 ? query.like("phone", `%${digits}%`) : query.ilike("full_name", `%${text}%`);
  }
  const { data, error } = await query;
  if (error) throw new Error("customers_unavailable");
  return data;
}

export async function report(from: string, to: string) {
  const supabase = await createClient();
  const [rows, branches] = await Promise.all([
    supabase.rpc("report_summary", { p_from: from, p_to: to }),
    supabase.from("branches").select("id, name_ar, name_en"),
  ]);
  if (rows.error || branches.error) throw new Error("report_unavailable");
  return rows.data.map((row) => ({ ...row, branch: branches.data.find((b) => b.id === row.branch_id) }));
}
