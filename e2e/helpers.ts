import { type Browser, type Page, expect, test as base } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import type { Database } from "../lib/supabase/database.types";

const env = Object.fromEntries(readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const url = env.NEXT_PUBLIC_SUPABASE_URL;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("e2e runs against a local backend only");

/** Seeded test people. They sign in with 123456. */
export const people = {
  owner: "0500000001", manager: "0500000002", dispatcher: "0500000003", laundry: "0500000004", rider: "0500000005", customer: "0500000101",
};
/** Map pictures and place names never come from the internet in tests. */
export async function offlineMap(page: Page) {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e8eefc" stroke="#c5d2f2"/></svg>' }));
}

export type Person = keyof typeof people;
export const state = (person: Person) => `.auth/${person}.json`;
export const ref = (code: string) => `00000000-0000-4000-8000-0000000000${code}`;
export const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** A real small JPEG, made once in the browser. */
export async function photo(page: Page): Promise<{ name: string; mimeType: string; buffer: Buffer }> {
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 900; canvas.height = 1200;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#dfe7ff"; c.fillRect(0, 0, 900, 1200);
    c.fillStyle = "#ffffff"; c.fillRect(200, 200, 500, 800);
    return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
  });
  return { name: "item.jpg", mimeType: "image/jpeg", buffer: Buffer.from(data, "base64") };
}

/** Waits for the page's code after every load. A click before that is lost, and a test clicks faster than people do. */
export function patient(page: Page): Page {
  // Every part, because the menu and the content become ready separately.
  const ready = () => page.waitForFunction(() => {
    const all = [...document.querySelectorAll("a, button, input, select, textarea")];
    return all.length > 0 && all.every((e) => Object.keys(e).some((k) => k.startsWith("__react")));
  });
  const { goto, reload } = page;
  page.goto = async (...args) => { const response = await goto.apply(page, args); await ready(); return response; };
  page.reload = async (...args) => { const response = await reload.apply(page, args); await ready(); return response; };
  return page;
}

export const test = base.extend({ page: async ({ page }, provide) => { await provide(patient(page)); } });

export async function as(browser: Browser, person: Person): Promise<Page> {
  const context = await browser.newContext({ storageState: state(person) });
  return patient(await context.newPage());
}

/** The rider works in the phone app, so tests act as the rider through the API. */
export const riderApi = () => api("+966500000005");

async function api(phone: string) {
  const supabase = createClient<Database>(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  for (let attempt = 0; attempt < 5; attempt++) {
    if (!(await supabase.auth.signInWithOtp({ phone })).error && !(await supabase.auth.verifyOtp({ phone, token: "123456", type: "sms" })).error) return supabase;
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`${phone} could not sign in`);
}

/** One booked thobe for the test customer, so a test does not depend on the ones before it. */
export async function bookOne() {
  const customer = await api("+966500000101");
  const [slots, lists] = await Promise.all([
    rpc(customer.rpc("available_slots", { p_zone_id: ref("c1") })),
    rpc(customer.from("price_lists").select("id").order("effective_from", { ascending: false }).limit(1)),
  ]);
  const slot = slots!.at(-1)!;
  await rpc(customer.rpc("book_order", {
    p_order_id: crypto.randomUUID(), p_service_id: ref("d1"), p_items: [{ item_type_id: ref("e1"), quantity: 1 }], p_address_id: ref("a1"),
    p_slot_id: slot.slot_id, p_pickup_date: slot.pickup_date, p_price_list_id: lists![0].id, p_payment_method: "cash",
  }));
}

export async function rpc<T>(call: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await call;
  if (error) throw new Error(error.message);
  return data;
}

export async function listAtDoor(rider: Awaited<ReturnType<typeof riderApi>>, order: string, jpeg: Buffer, types = ["e1", "e2"]) {
  await rpc(rider.rpc("start_itemizing", { p_order_id: order }));
  for (const type of types) {
    const item = crypto.randomUUID();
    const picture = crypto.randomUUID();
    await rpc(rider.rpc("upsert_item", { p_item_id: item, p_order_id: order, p_item_type_id: ref(type), p_conditions: type === "e2" ? ["stain"] : [] }));
    const { error } = await rider.storage.from("item-photos").upload(`${order}/${item}/${picture}.jpg`, new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }));
    if (error) throw error;
    await rpc(rider.rpc("register_item_photo", { p_photo_id: picture, p_item_id: item }));
  }
  await rpc(rider.rpc("submit_items", { p_order_id: order }));
}

export async function noSidewaysScroll(page: Page, name: string) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra, `${name} is wider than the screen`).toBeLessThanOrEqual(0);
}
