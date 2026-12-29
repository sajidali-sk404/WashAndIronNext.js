import "server-only";
import { notFound } from "next/navigation";
import { getDictionary } from "./dictionary";
import { hasLocale } from "./i18n";

/** Language and strings for a page, or a 404 for an unknown language. */
export async function pageContext(params: Promise<{ lang: string }>) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return { lang, t: await getDictionary(lang) };
}
