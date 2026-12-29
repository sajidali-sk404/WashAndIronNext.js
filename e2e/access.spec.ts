import { expect } from "@playwright/test";
import ar from "../dictionaries/ar.json" with { type: "json" };
import en from "../dictionaries/en.json" with { type: "json" };
import { as, bookOne, noSidewaysScroll, type Person, photo, test, patient } from "./helpers";

const pages = {
  "/dashboard": ["owner", "manager", "dispatcher"],
  "/dashboard/dispatch": ["owner", "manager", "dispatcher"],
  "/dashboard/customers": ["owner", "manager", "dispatcher"],
  "/dashboard/reports": ["owner", "manager"],
  "/floor": ["owner", "manager", "laundry"],
  "/dashboard/settings": ["owner", "manager", "dispatcher", "laundry"],
  "/dashboard/settings/places": ["owner"],
  "/dashboard/settings/staff": ["owner"],
};

test("guests are sent to sign in and come back", async ({ page }) => {
  for (const path of [...Object.keys(pages), "/track/00000000-0000-4000-8000-00000000ffff"]) {
    await page.goto(`/en${path}`);
    await expect(page).toHaveURL(new RegExp(`/en/login\\?next=`));
  }
  await page.goto("/en/login?next=https://evil.test");
  await expect(page.getByLabel(en.auth.phone)).toBeVisible();
});

for (const person of ["owner", "manager", "dispatcher", "laundry", "rider", "customer"] as Person[]) {
  test(`${person} opens only the pages of that role`, async ({ browser }) => {
    const page = await as(browser, person);
    for (const [path, allowed] of Object.entries(pages)) {
      await page.goto(`/en${path}`);
      if (allowed.includes(person)) await expect(page, `${person} opens ${path}`).toHaveURL(new RegExp(`/en${path}$`));
      else await expect(page, `${person} is refused ${path}`).toHaveURL(/\/en\/no-access$/);
    }
  });
}

test("a stranger's order is not found, and unknown pages have a 404", async ({ browser, page }) => {
  const customer = await as(browser, "customer");
  await customer.goto("/en/track/00000000-0000-4000-8000-00000000ffff");
  await expect(customer.getByRole("heading", { name: en.common.notFound })).toBeVisible();
  expect((await page.goto("/ar/nothing-here"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: ar.common.notFound })).toBeVisible();
});

test("only the owner changes prices, and booked orders keep theirs", async ({ browser, page }) => {
  const manager = await as(browser, "manager");
  await manager.goto("/en/dashboard/settings");
  await expect(manager.getByText(en.settings.viewOnly)).toBeVisible();
  await expect(manager.getByLabel("Thobe, Wash and iron", { exact: true })).toBeDisabled();
  await expect(manager.getByRole("button", { name: en.settings.publish })).toHaveCount(0);

  await bookOne();
  const customer = await as(browser, "customer");
  await customer.goto("/en/track");
  await expect(customer.getByRole("main").getByRole("listitem").first()).toBeVisible();
  const before = await customer.getByRole("main").getByRole("listitem").allInnerTexts();
  expect(before.length).toBeGreaterThan(0);

  const owner = await as(browser, "owner");
  await owner.goto("/en/dashboard/settings");
  const thobe = owner.getByLabel("Thobe, Wash and iron", { exact: true });
  await thobe.fill("1.2.3");
  await owner.getByRole("button", { name: en.settings.publish }).click();
  await expect(owner.getByText(en.errors.bad_price)).toBeVisible();
  await thobe.fill("١٠٫٥");
  await owner.getByRole("button", { name: en.settings.publish }).click();
  await expect(owner.getByText(en.settings.published)).toBeVisible();
  await expect(owner.getByText("Thobe, Wash and iron: SAR 9 → SAR 10.50").first()).toBeVisible();
  await page.goto("/en/prices");
  await expect(page.getByText("SAR 10.50")).toBeVisible();
  await customer.reload();
  await expect.poll(() => customer.getByRole("main").getByRole("listitem").allInnerTexts()).toEqual(before);

  await owner.getByRole("listitem").filter({ hasText: "Thobe" }).first().getByRole("button", { name: en.common.edit }).click();
  await owner.getByLabel("Change the image of Thobe").setInputFiles(await photo(owner));
  await expect(owner.getByRole("button", { name: en.settings.undoImage })).toBeVisible();
  await page.reload();
  const image = page.locator("img[src*='/catalogue/']").first();
  await expect(image).toBeVisible();
  expect(await image.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
  await owner.getByRole("button", { name: en.settings.undoImage }).click();
  await expect(owner.getByRole("button", { name: en.settings.undoImage })).toHaveCount(0);

  await thobe.fill("9");
  await owner.getByRole("button", { name: en.settings.publish }).click();
  await expect(thobe).toHaveValue("9");
  await expect(owner.getByText("Thobe, Wash and iron: SAR 10.50 → SAR 9").first()).toBeVisible();
});

test("the owner adds staff and switches them off", async ({ browser }) => {
  const owner = await as(browser, "owner");
  await owner.goto("/en/dashboard/settings/staff");
  const name = `Test Rider ${Date.now()}`;
  await owner.getByLabel(en.auth.name).fill(name);
  await owner.getByLabel(en.auth.phone).fill(`05${String(Date.now()).slice(-8)}`);
  await owner.getByRole("button", { name: en.staff.create }).click();
  await expect(owner.getByText(en.staff.created)).toBeVisible();
  const row = owner.getByRole("listitem").filter({ hasText: name });
  await row.getByRole("button").click();
  await expect(row.getByText(en.staff.inactive)).toBeVisible();
});

test("every page fits a 360 px phone in both languages", async ({ browser }) => {
  const visits: [Person | null, string[]][] = [
    [null, ["", "/prices", "/order", "/login", "/account", "/track", "/business", "/business/order", "/privacy", "/terms"]],
    ["customer", ["/order", "/track", "/account", "/business"]],
    ["owner", ["/dashboard", "/dashboard/dispatch", "/dashboard/customers", "/dashboard/reports", "/floor", "/dashboard/settings", "/dashboard/settings/places", "/dashboard/settings/staff"]],
  ];
  for (const [person, paths] of visits) {
    const page = person ? await as(browser, person) : patient(await (await browser.newContext()).newPage());
    const problems: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
    page.on("pageerror", (e) => problems.push(e.message));
    await page.setViewportSize({ width: 360, height: 780 });
    for (const lang of ["ar", "en"]) {
      for (const path of paths) {
        await page.goto(`/${lang}${path}`);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await noSidewaysScroll(page, `${lang}${path}`);
        await page.screenshot({ path: `test-results/shots/${person ?? "guest"}${path.replaceAll("/", "-")}-${lang}.png`, fullPage: true });
      }
    }
    expect(problems).toEqual([]);
  }
});
