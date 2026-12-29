import "server-only";
import type en from "@/dictionaries/en.json";
import type { Locale } from "./i18n";

export type Dictionary = typeof en;

const load: Record<Locale, () => Promise<Dictionary>> = {
  ar: () => import("@/dictionaries/ar.json").then((m) => m.default),
  en: () => import("@/dictionaries/en.json").then((m) => m.default),
};

export const getDictionary = (lang: Locale) => load[lang]();
