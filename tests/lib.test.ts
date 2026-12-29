import { describe, expect, it } from "vitest";
import ar from "@/dictionaries/ar.json";
import en from "@/dictionaries/en.json";
import { maxQuantity, parseBasket } from "@/features/basket/store";
import { estimate } from "@/features/basket/estimate";
import type { Catalogue } from "@/features/catalogue/queries";
import { codeOf, errorText } from "@/lib/errors";
import { clock, day, money, moneyInput, parseMoney, parsePhone, riyadhDate } from "@/lib/format";
import { fill, safeNext } from "@/lib/i18n";
import { canCancel, latestPhotos, stepsFor } from "@/lib/orders";

describe("money", () => {
  it("shows whole halalas without floating point", () => {
    expect(money(900, "en")).toBe("SAR 9");
    expect(money(905, "ar")).toBe("9.05 ريال");
    expect(money(-50, "en")).toBe("SAR -0.50");
  });
  it("reads typed prices in both kinds of digits", () => {
    expect(parseMoney("9")).toBe(900);
    expect(parseMoney("٩٫٥")).toBe(950);
    expect(parseMoney("19.99")).toBe(1999);
    for (const bad of ["", "1.2.3", "-1", "9.999", "abc", "1e3"]) expect(parseMoney(bad)).toBeNull();
  });
  it("round-trips through the input", () => {
    for (const halalas of [1, 99, 100, 905, 5900, 1999]) expect(parseMoney(moneyInput(halalas))).toBe(halalas);
  });
});

describe("phone numbers", () => {
  it("accepts the usual ways to write a Saudi mobile", () => {
    for (const text of ["0500000101", "500000101", "+966 50 000 0101", "00966500000101", "٠٥٠٠٠٠٠١٠١"]) {
      expect(parsePhone(text)).toBe("+966500000101");
    }
  });
  it("refuses anything else", () => {
    for (const text of ["", "0400000101", "05000001", "+971500000101", "05000001012"]) expect(parsePhone(text)).toBeNull();
  });
});

describe("dates", () => {
  it("uses Riyadh for today", () => {
    expect(riyadhDate(0, new Date("2026-12-29T21:30:00Z"))).toBe("2026-12-30");
    expect(riyadhDate(-1, new Date("2026-12-29T12:00:00Z"))).toBe("2026-12-28");
  });
  it("shows Gregorian dates with one set of digits", () => {
    expect(day("2026-12-31", "ar")).toMatch(/31/);
    expect(day("2026-12-31", "en")).toMatch(/Thursday/);
    expect(clock("17:00:00", "en")).toMatch(/5:00/);
  });
});

describe("dictionaries", () => {
  const flat = (value: object, path = ""): string[] =>
    Object.entries(value).flatMap(([k, v]) => (typeof v === "string" ? [`${path}${k}`] : flat(v, `${path}${k}.`)));
  const read = (value: object, path: string) => path.split(".").reduce((v: never, k) => v[k], value as never) as string;
  it("have the same keys and placeholders, and no empty text", () => {
    expect(flat(ar)).toEqual(flat(en));
    for (const path of flat(en)) {
      expect(read(ar, path).trim(), path).not.toBe("");
      expect(read(ar, path).match(/\{\w+\}/g)?.sort(), path).toEqual(read(en, path).match(/\{\w+\}/g)?.sort());
    }
  });
  it("fills placeholders", () => expect(fill("{a} of {b} {c}", { a: 1, b: "x" })).toBe("1 of x {c}"));
});

describe("return links", () => {
  it("stay on this site", () => {
    expect(safeNext("/ar/track/abc-1", "/ar")).toBe("/ar/track/abc-1");
    for (const bad of ["https://evil.test", "//evil.test", "/ar//evil.test", "/fr/x", "/ar/../x", "javascript:alert(1)", null]) {
      expect(safeNext(bad, "/ar")).toBe("/ar");
    }
  });
});

describe("errors", () => {
  it("keeps private details out", () => {
    expect(codeOf({ code: "P0001", message: "slot_full" })).toBe("slot_full");
    expect(codeOf({ code: "42501", message: "permission denied for table orders" })).toBe("not_allowed");
    expect(codeOf({ code: "23505", message: "Key (phone)=(+966…) exists" })).toBe("internal_error");
    expect(errorText("unknown_code", en.errors)).toBe(en.errors.internal_error);
  });
});

describe("basket", () => {
  const catalogue: Catalogue = {
    priceListId: "p", deliveryFee: 1200,
    services: [{ id: "wash", code: "wash", name_ar: "", name_en: "", turnaround_hours: 24 }, { id: "iron", code: "iron", name_ar: "", name_en: "", turnaround_hours: 24 }],
    items: [
      { id: "thobe", name_ar: "", name_en: "", image_path: null, prices: { wash: 900, iron: 300 } },
      { id: "blanket", name_ar: "", name_en: "", image_path: null, prices: { wash: 2600 } },
    ],
  };
  it("prices items with the current list and adds one delivery fee", () => {
    const result = estimate({ serviceId: "wash", items: { thobe: 2, blanket: 1 } }, catalogue);
    expect(result).toMatchObject({ count: 3, subtotal: 4400, total: 5600, skipped: 0 });
  });
  it("leaves out items the service does not offer", () => {
    expect(estimate({ serviceId: "iron", items: { thobe: 1, blanket: 2 } }, catalogue)).toMatchObject({ count: 1, total: 1500, skipped: 2 });
  });
  it("costs nothing when empty", () => expect(estimate({ serviceId: null, items: {} }, catalogue).total).toBe(0));
  it("survives damaged storage", () => {
    expect(parseBasket('{"items":{"a":900}}').items).toEqual({});
    expect(parseBasket('{"items":{"a":900}}', maxQuantity.business).items).toEqual({ a: 900 });
    for (const bad of [null, "", "{", "null", '{"items":{"a":-1,"b":1.5,"c":"2"}}']) expect(parseBasket(bad).items).toEqual({});
  });
});

describe("orders", () => {
  it("follow the route the rider chose", () => {
    expect(stepsFor("door").indexOf("received")).toBeGreaterThan(stepsFor("door").indexOf("confirmed"));
    expect(stepsFor("laundry").indexOf("received")).toBeLessThan(stepsFor("laundry").indexOf("itemizing"));
  });
  it("can be cancelled only while the items are with the customer", () => {
    expect(canCancel("booked", null)).toBe(true);
    expect(canCancel("awaiting_confirmation", "door")).toBe(true);
    expect(canCancel("awaiting_confirmation", "laundry")).toBe(false);
    expect(canCancel("confirmed", "door")).toBe(false);
  });
  it("show the newest version of each photo", () => {
    const photos = [{ view_no: 2, version: 1 }, { view_no: 1, version: 2 }, { view_no: 1, version: 1 }];
    expect(latestPhotos(photos)).toEqual([{ view_no: 1, version: 2 }, { view_no: 2, version: 1 }]);
  });
});
