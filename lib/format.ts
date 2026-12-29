import type { Locale } from "./i18n";

// Digits shown in Arabic screens are still undecided (9 or ٩). Change it here only.
const intl: Record<Locale, string> = {
  ar: "ar-SA-u-ca-gregory-nu-latn",
  en: "en-GB-u-ca-gregory-nu-latn",
};
const timeZone = "Asia/Riyadh";

/** Whole halalas to "9 ريال" or "SAR 9.50". */
export function money(halalas: number, lang: Locale): string {
  const sign = halalas < 0 ? "-" : "";
  const value = Math.abs(halalas);
  const fraction = value % 100;
  const amount = `${sign}${Math.trunc(value / 100)}${fraction ? `.${String(fraction).padStart(2, "0")}` : ""}`;
  return lang === "ar" ? `${amount} ريال` : `SAR ${amount}`;
}

/** Riyals as typed ("9", "٩٫٥٠") to halalas. Null when it is not a valid price. */
export function parseMoney(text: string): number | null {
  const clean = latinDigits(text).replace(/[٫,]/g, ".").trim();
  const match = /^(\d{1,5})(?:\.(\d{1,2}))?$/.exec(clean);
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
}

/** Halalas to the text shown in a price input. */
export const moneyInput = (halalas: number) =>
  halalas % 100 ? (halalas / 100).toFixed(2) : String(halalas / 100);

export const latinDigits = (text: string) =>
  text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) & 0xf));

/** Any common way of writing a Saudi mobile number to +9665XXXXXXXX. */
export function parsePhone(text: string): string | null {
  const digits = latinDigits(text).replace(/\D/g, "").replace(/^00/, "");
  const match = /^(?:966|0)?(5\d{8})$/.exec(digits);
  return match ? `+966${match[1]}` : null;
}

export const showPhone = (phone: string | null) => (phone ? phone.replace(/^\+966/, "0") : "");

/** A calendar date such as a pickup day ("2026-12-31"). */
export const day = (date: string, lang: Locale) =>
  new Intl.DateTimeFormat(intl[lang], { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));

export const dateTime = (iso: string, lang: Locale) =>
  new Intl.DateTimeFormat(intl[lang], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone })
    .format(new Date(iso));

/** "17:00:00" to "5:00 PM". */
export const clock = (time: string, lang: Locale) =>
  new Intl.DateTimeFormat(intl[lang], { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" })
    .format(new Date(`1970-01-01T${time.slice(0, 5)}:00Z`));

export const weekdayName = (weekday: number, lang: Locale) =>
  new Intl.DateTimeFormat(intl[lang], { weekday: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(2026, 0, 4 + weekday)));

/** Today in Riyadh as YYYY-MM-DD, moved by a number of days. */
export function riyadhDate(offset = 0, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(now.getTime() + offset * 86_400_000));
}
