export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar";

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

export const direction = (lang: Locale) => (lang === "ar" ? "rtl" : "ltr");

/** Picks the `_ar` or `_en` column of a database row. */
export const nameOf = (row: { name_ar: string; name_en: string } | null | undefined, lang: Locale) =>
  row ? (lang === "ar" ? row.name_ar : row.name_en) : "";

/** "Hello {name}" with { name: "Sara" }. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key) => String(values[key] ?? match));

/** Only same-site paths, so a sign-in link cannot send people elsewhere. */
export function safeNext(value: string | undefined | null, fallback: string): string {
  if (!value || !/^\/(ar|en)(\/[\w\-/]*)?(\?resume=1)?$/.test(value) || value.includes("//")) return fallback;
  return value;
}
