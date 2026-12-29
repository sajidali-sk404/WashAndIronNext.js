import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import ar from "../dictionaries/ar.json" with { type: "json" };
import en from "../dictionaries/en.json" with { type: "json" };
import { site } from "../playwright.config";
import { as, noSidewaysScroll, offlineMap, test, patient } from "./helpers";

// Run with PLACES_PROVIDER=fake: every search finds one place in Olaya.
const book = (page: Page, text: string) => page.getByRole("button", { name: text }).filter({ visible: true }).click();
const signIn = async (page: Page, phone: string) => {
  await page.getByLabel(en.auth.phone).fill(phone);
  await page.getByRole("button", { name: en.auth.send }).click();
  await page.getByLabel(en.auth.code).fill("123456");
  await page.getByRole("button", { name: en.auth.verify }).click();
};

test("a customer sets the pickup place by search, by location and by hand", async ({ browser }) => {
  const page = await as(browser, "customer");
  await offlineMap(page);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/ar/account");
  await page.getByRole("button", { name: ar.common.add, exact: true }).click();
  const confirm = page.getByRole("button", { name: ar.map.confirm });
  await expect(page.getByLabel(ar.map.label)).toBeVisible();
  await expect(confirm).toBeDisabled();

  // Jeddah is not served.
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation({ latitude: 21.5433, longitude: 39.1728 });
  await page.getByRole("button", { name: ar.map.mine }).click();
  await confirm.click();
  await expect(page.getByText(ar.errors.outside_area)).toBeVisible();

  await page.getByLabel(ar.map.search).fill("ع");
  await page.getByRole("button", { name: ar.map.find, exact: true }).click();
  await expect(page.getByText(ar.errors.search_short)).toBeVisible();
  await page.getByLabel(ar.map.search).fill("العليا");
  await page.keyboard.press("Enter");
  await page.getByRole("list", { name: ar.map.results }).getByRole("button").click();
  await noSidewaysScroll(page, "map");
  await page.waitForTimeout(600);
  await page.screenshot({ path: "test-results/shots/map-ar.png" });

  // Dragging moves the pin away from the place that was found.
  const box = (await page.getByLabel(ar.map.label).boundingBox())!;
  await page.mouse.move(box.x + 150, box.y + 150);
  await page.mouse.down();
  await page.mouse.move(box.x + 90, box.y + 110, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  await confirm.click();
  await expect(page.getByText(`${ar.map.pinned}: العليا`)).toBeVisible();
  await expect(page.getByLabel(ar.account.street)).toHaveValue("Invented Street");
  const name = `مكان ${Date.now()}`;
  await page.getByLabel(ar.account.label).fill(name);
  await page.getByRole("button", { name: ar.common.save, exact: true }).last().click();
  await expect(page.getByRole("listitem").filter({ hasText: name })).toBeVisible();
  await page.getByRole("listitem").filter({ hasText: name }).getByRole("button", { name: ar.common.remove }).click();
  await expect(page.getByRole("listitem").filter({ hasText: name })).toHaveCount(0);
});

test("a business orders 500 pieces in its own basket, and a guest tracks the order", async ({ browser, page }) => {
  await offlineMap(page);
  await page.goto("/en");
  await page.getByRole("link", { name: en.business.more }).last().click();
  await page.getByRole("link", { name: en.business.start }).click();
  await page.getByLabel("Quantity of Thobe").fill("٥٠٠");
  await expect(page.getByText("SAR 4512").filter({ visible: true })).toBeVisible();
  await book(page, en.order.book);
  await signIn(page, "0500000105");
  await page.getByLabel(en.auth.name).fill("Test Hotel Manager");
  await page.getByRole("button", { name: en.auth.create }).click();

  await page.getByLabel(en.business.name).fill("Test Hotel");
  await page.getByLabel(en.business.cr).fill("123");
  await page.getByRole("button", { name: en.business.save }).click();
  await expect(page.getByText(en.errors.bad_cr)).toBeVisible();
  await page.getByLabel(en.business.cr).fill("١٠١٠٠٠٠٠٠١");
  await page.getByLabel(en.business.vat).fill("300000000000003");
  await page.getByRole("button", { name: en.business.save }).click();

  await page.getByLabel(en.map.search).fill("Olaya");
  await page.getByRole("button", { name: en.map.find, exact: true }).click();
  await page.getByRole("list", { name: en.map.results }).getByRole("button").click();
  await page.getByRole("button", { name: en.map.confirm }).click();
  await page.getByRole("button", { name: en.common.save, exact: true }).click();
  await page.locator("fieldset").last().getByRole("button").first().click();
  await page.getByRole("button", { name: en.common.next }).click();
  await page.getByRole("button", { name: en.order.confirm }).click();
  await expect(page).toHaveURL(/track\/[0-9a-f-]{36}$/);
  const number = await page.getByRole("heading", { level: 1 }).innerText();
  await page.goto("/en/business");
  await expect(page.getByRole("heading", { level: 1, name: "Test Hotel" })).toBeVisible();
  await expect(page.getByText(number)).toBeVisible();
  // The personal basket was never touched.
  await page.goto("/en/order");
  await expect(page.getByLabel("Quantity of Thobe")).toHaveValue("0");

  const dispatcher = await as(browser, "dispatcher");
  await dispatcher.goto("/en/dashboard/dispatch");
  const card = dispatcher.getByRole("article").filter({ hasText: number });
  await expect(card.getByText("Business: Test Hotel")).toBeVisible();
  await card.getByRole("link", { name: number }).click();
  await expect(dispatcher.getByRole("link", { name: en.map.open })).toHaveAttribute("href", /query=24\.69,46\.685$/);

  const guest = patient(await (await browser.newContext()).newPage());
  await guest.goto("/en/track");
  await guest.getByLabel(en.track.number).fill(number);
  await guest.getByLabel(en.auth.phone).fill("0500000101");
  await guest.getByRole("button", { name: en.track.find }).click();
  await expect(guest.getByText(en.errors.order_not_found)).toBeVisible();
  await guest.getByLabel(en.auth.phone).fill("٠٥٠٠٠٠٠١٠٥");
  await guest.getByRole("button", { name: en.track.find }).click();
  await expect(guest.getByRole("heading", { name: number })).toBeVisible();
  await expect(guest.getByText(en.status.booked, { exact: true }).first()).toBeVisible();
  expect(await guest.getByRole("main").innerText()).not.toMatch(/Test Hotel|Invented|SAR/);
  await guest.screenshot({ path: "test-results/shots/track-guest.png", fullPage: true });
});

test("a Google account adds a mobile number before booking", async ({ browser }) => {
  const read = (file: string) => Object.fromEntries(readFileSync(file, "utf8").split(/\r?\n/).filter((l) => /^[A-Z]/.test(l) && l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^(["'])(.*)\1$/, "$2")]));
  const env = { ...read("../supabase/local/.env"), ...read(".env.local") };
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  // Google itself cannot run here, so the server makes the same kind of account: an email and no phone.
  const admin = createClient(url, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const email = `google.${Date.now()}@example.com`;
  const made = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: "Test Google Name" } });
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const jar: { name: string; value: string }[] = [];
  const session = createServerClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { cookies: { getAll: () => jar, setAll: (list) => { jar.push(...list); } } });
  expect((await session.auth.verifyOtp({ token_hash: link.data.properties!.hashed_token, type: "email" })).error).toBeNull();
  const context = await browser.newContext();
  await context.addCookies(jar.map(({ name, value }) => ({ name, value, url: site })));
  const page = patient(await context.newPage());
  await page.goto("/en/order");
  await page.getByRole("button", { name: "Add Thobe" }).click();
  // This is where Google returns to after "Book order".
  await page.goto("/en/order?resume=1");
  await expect(page.getByRole("heading", { name: en.auth.addPhone })).toBeVisible();
  await page.getByLabel(en.auth.phone).fill("0500000101");
  await page.getByRole("button", { name: en.auth.send }).click();
  await expect(page.getByText(en.errors.phone_taken)).toBeVisible();
  await signIn(page, "0500000106");
  await expect(page.getByLabel(en.auth.name)).toHaveValue("Test Google Name");
  await page.getByRole("button", { name: en.auth.create }).click();
  await expect(page.getByRole("heading", { name: en.order.where })).toBeVisible();
  await page.goto("/en/account");
  await expect(page.getByText(email)).toBeVisible();
  await admin.auth.admin.deleteUser(made.data.user!.id);
});

test("Continue with Google goes to Google and explains a failure", async ({ page }) => {
  let asked = "";
  await page.route("**/auth/v1/authorize**", (route) => {
    asked = route.request().url();
    return route.fulfill({ status: 303, headers: { Location: `${site}/auth/callback?error=access_denied&next=%2Fen%2Forder%3Fresume%3D1` } });
  });
  await page.goto("/en/order");
  await page.getByRole("button", { name: "Add Thobe" }).click();
  await book(page, en.order.book);
  await page.getByRole("button", { name: en.auth.google }).click();
  await expect(page).toHaveURL(/\/en\/login\?problem=google$/);
  await expect(page.getByText(en.errors.google_failed)).toBeVisible();
  const query = new URL(asked).searchParams;
  expect(query.get("provider")).toBe("google");
  expect(query.get("redirect_to")).toBe(`${site}/auth/callback?next=%2Fen%2Forder%3Fresume%3D1`);
  await page.goto("/en/order");
  await expect(page.getByLabel("Quantity of Thobe")).toHaveValue("1");
});
