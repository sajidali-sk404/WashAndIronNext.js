import { expect } from "@playwright/test";
import ar from "../dictionaries/ar.json" with { type: "json" };
import en from "../dictionaries/en.json" with { type: "json" };
import { as, listAtDoor, people, photo, riderApi, rpc, test } from "./helpers";

test("a guest fills a basket, signs in only to book, and the order is delivered (Arabic)", async ({ browser, page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/ar$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByRole("link", { name: ar.home.cta }).click();
  await page.getByRole("button", { name: `زد ثوب` }).click();
  await page.getByRole("button", { name: `زد قميص` }).click();
  const total = page.getByText("29 ريال").filter({ visible: true });
  await expect(total).toHaveCount(1);
  await page.reload();
  await expect(total).toHaveCount(1);

  await page.getByRole("button", { name: ar.order.book }).filter({ visible: true }).click();
  await expect(page.getByText("سلتك محفوظة")).toBeVisible();
  await page.getByLabel(ar.auth.phone).fill("123");
  await page.getByRole("button", { name: ar.auth.send }).click();
  await expect(page.getByText(ar.errors.bad_phone)).toBeVisible();
  await page.getByLabel(ar.auth.phone).fill(people.customer);
  await page.getByRole("button", { name: ar.auth.send }).click();
  await page.getByLabel(ar.auth.code).fill("000000");
  await page.getByRole("button", { name: ar.auth.verify }).click();
  await expect(page.getByText(ar.errors.bad_code)).toBeVisible();
  await page.getByLabel(ar.auth.code).fill("123456");
  await page.getByRole("button", { name: ar.auth.verify }).click();

  await page.locator("fieldset").last().getByRole("button").first().click();
  await page.getByRole("button", { name: ar.common.next }).click();
  await expect(page.getByText("29 ريال")).toBeVisible();
  await page.getByRole("button", { name: ar.order.confirm }).click();
  await expect(page).toHaveURL(/\/ar\/track\/[0-9a-f-]{36}$/);
  const order = page.url().split("/").pop()!;
  const number = await page.getByRole("heading", { level: 1 }).innerText();
  expect(await page.evaluate(() => localStorage.getItem("basket"))).toContain('"items":{}');

  const dispatcher = await as(browser, "dispatcher");
  await dispatcher.goto("/en/dashboard/dispatch");
  const card = dispatcher.getByRole("article").filter({ hasText: number });
  await card.getByRole("combobox").selectOption({ label: (await card.getByRole("option").nth(1).innerText()) });
  await card.getByRole("button", { name: en.dispatch.assign }).click();
  await expect(card.getByText(en.staffStatus.rider_assigned)).toBeVisible();

  const rider = await riderApi();
  await listAtDoor(rider, order, (await photo(page)).buffer);

  // The page updates by itself, and shows the photos and conditions.
  await expect(page.getByRole("heading", { name: ar.approve.title })).toBeVisible();
  await expect(page.getByRole("img", { name: "صورة قميص" })).toBeVisible();
  expect(await page.getByRole("img", { name: "صورة قميص" }).evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
  await expect(page.getByText(ar.conditions.stain, { exact: true })).toBeVisible();

  // Something is wrong: the order goes back, then returns with a new revision.
  await page.getByRole("button", { name: ar.approve.wrong }).click();
  await page.getByLabel(ar.approve.wrongLabel).fill("البقعة قديمة");
  await page.getByRole("button", { name: ar.approve.sendBack }).click();
  await expect(page.getByRole("heading", { name: ar.approve.title })).toHaveCount(0);
  await rpc(rider.rpc("submit_items", { p_order_id: order }));
  await page.getByRole("button", { name: /موافق على 29/ }).click();
  await expect(page.locator("header").getByText(ar.status.confirmed)).toBeVisible();

  const laundry = await as(browser, "laundry");
  await laundry.goto("/ar/floor");
  await laundry.getByLabel(ar.floor.scan).fill(number.replace("WI-", "").replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]));
  await laundry.keyboard.press("Enter");
  await laundry.getByRole("button", { name: ar.floor.receive }).click();
  await laundry.getByRole("button", { name: ar.floor.clean }).click();
  await expect(laundry.getByRole("button", { name: ar.floor.ready })).toBeEnabled();
  expect(await laundry.content()).not.toMatch(/966500000101|0500000101|Invented Street/);

  // One item has a problem. Only it stops.
  const shirt = laundry.getByRole("listitem").filter({ hasText: "قميص" });
  await shirt.getByRole("button", { name: ar.floor.report }).click();
  await shirt.getByRole("button", { name: ar.kinds.tear }).click();
  await shirt.getByLabel(ar.floor.problemPhoto).setInputFiles(await photo(laundry));
  await shirt.getByRole("button", { name: ar.floor.sendProblem }).click();
  await expect(shirt.getByText(ar.issue.onHold)).toBeVisible();
  await expect(laundry.getByRole("button", { name: ar.floor.ready })).toBeDisabled();

  await expect(page.getByRole("heading", { name: ar.issue.title })).toBeVisible();
  await expect(page.getByRole("img", { name: "صورة تمزق" })).toBeVisible();
  await page.getByRole("button", { name: ar.issue.giveBack }).click();
  await expect(page.getByText("21 ريال").first()).toBeVisible();
  await laundry.reload();
  await laundry.getByRole("button", { name: ar.floor.ready }).click();

  await dispatcher.goto("/en/dashboard/dispatch");
  await card.getByRole("combobox").selectOption({ index: 1 });
  await card.getByRole("button", { name: en.dispatch.assign }).click();
  await card.getByRole("button", { name: en.dispatch.send }).click();
  await expect(card.getByText(en.staffStatus.out_for_delivery)).toBeVisible();

  await page.getByRole("button", { name: ar.delivery.show }).click();
  const code = (await page.locator("output").innerText()).trim();
  expect(code).toMatch(/^\d{6}$/);
  expect(await rpc(rider.rpc("record_cash_payment", { p_payment_id: crypto.randomUUID(), p_order_id: order }))).toBe(2100);
  expect(await rpc(rider.rpc("complete_delivery", { p_order_id: order, p_code: code }))).toEqual({ ok: true });
  await expect(page.locator("header").getByText(ar.status.delivered)).toBeVisible();

  await page.getByLabel(ar.complaint.label).fill("وصل الثوب متأخراً");
  await page.getByRole("button", { name: ar.complaint.send }).click();
  await expect(page.getByText(ar.complaint.sent)).toBeVisible();
  const manager = await as(browser, "manager");
  await manager.goto(`/en/dashboard/orders/${order}`);
  await manager.getByLabel(en.complaint.answer).fill("نعتذر لك");
  await manager.getByRole("button", { name: en.dash.answer }).click();
  await expect(manager.getByText("نعتذر لك")).toBeVisible();
  await manager.getByRole("button", { name: en.dash.requestInvoice }).click();
  await expect(manager.getByText(en.dash.invoice_requested)).toBeVisible();
});

test("sealed bags are photographed at the laundry and paid online (English)", async ({ browser }) => {
  test.setTimeout(150_000);
  const page = await as(browser, "customer");
  await page.goto("/en/order");
  await page.getByRole("button", { name: /Express/ }).click();
  await page.getByRole("button", { name: "Add Bisht" }).click();
  await page.getByRole("button", { name: en.order.book }).filter({ visible: true }).click();
  await page.locator("fieldset").last().getByRole("button").first().click();
  await page.getByText(en.order.online, { exact: true }).click();
  await page.getByRole("button", { name: en.common.next }).click();
  await page.getByRole("button", { name: en.order.confirm }).click();
  await expect(page).toHaveURL(/track\/[0-9a-f-]{36}$/);
  const order = page.url().split("/").pop()!;
  const number = await page.getByRole("heading", { level: 1 }).innerText();

  const dispatcher = await as(browser, "dispatcher");
  await dispatcher.goto("/en/dashboard/dispatch");
  const card = dispatcher.getByRole("article").filter({ hasText: number });
  await card.getByRole("combobox").selectOption({ index: 1 });
  await card.getByRole("button", { name: en.dispatch.assign }).click();
  await expect(card.getByText(en.staffStatus.rider_assigned)).toBeVisible();
  const rider = await riderApi();
  await rpc(rider.rpc("receive_bags", { p_order_id: order, p_bags: [{ id: crypto.randomUUID(), seal_code: "S-77" }] }));

  const laundry = await as(browser, "laundry");
  await laundry.goto("/en/floor");
  await laundry.getByRole("link", { name: number }).click();
  await laundry.getByRole("button", { name: en.floor.receive }).click();
  await laundry.getByRole("button", { name: en.floor.list, exact: true }).click();
  await expect(laundry.getByText("S-77")).toBeVisible();
  await expect(laundry.getByRole("button", { name: en.floor.submit })).toBeDisabled();
  await laundry.getByRole("button", { name: "Bisht" }).click();
  await laundry.getByRole("button", { name: en.conditions.worn }).click();
  await laundry.getByLabel(en.floor.addPhoto).setInputFiles(await photo(laundry));
  await expect(laundry.getByRole("img", { name: "Photo of Bisht" })).toBeVisible();
  await laundry.getByRole("button", { name: "Thobe" }).click();
  await laundry.getByRole("button", { name: en.floor.addCount }).click();
  await expect(laundry.getByText(en.track.countOnly)).toBeVisible();
  await laundry.getByRole("button", { name: en.floor.submit }).click();
  await expect(laundry.getByText(en.floor.sent)).toBeVisible();

  await expect(page.getByText("You estimated 1 items. The count is 2.")).toBeVisible();
  await expect(page.getByText(en.track.countOnly)).toBeVisible();
  await page.getByRole("button", { name: /Approve SAR 84/ }).click();
  await page.getByRole("button", { name: /Pay SAR 84/ }).click();
  // The first payment waits for two server functions to start.
  await expect(page.getByText(en.pay.paid)).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("button", { name: /Pay SAR/ })).toHaveCount(0);
  await laundry.reload();
  await laundry.getByRole("button", { name: en.floor.clean }).click();
  await laundry.getByRole("button", { name: en.floor.ready }).click();
  await expect(page.getByRole("button", { name: en.delivery.show })).toBeVisible();
});

test("an order can be cancelled before pickup", async ({ browser }) => {
  const page = await as(browser, "customer");
  await page.goto("/en/order");
  await page.getByRole("button", { name: "Add Abaya" }).click();
  await page.getByRole("button", { name: en.order.book }).filter({ visible: true }).click();
  await page.locator("fieldset").last().getByRole("button").last().click();
  await page.getByRole("button", { name: en.common.next }).click();
  await page.getByRole("button", { name: en.order.confirm }).click();
  await page.getByRole("button", { name: en.track.cancel }).click();
  await page.getByRole("button", { name: en.track.cancelYes }).click();
  await expect(page.locator("header").getByText(en.status.cancelled)).toBeVisible();
  await page.getByRole("button", { name: en.track.again }).click();
  await expect(page.getByLabel("Quantity of Abaya")).toHaveValue("1");
});
