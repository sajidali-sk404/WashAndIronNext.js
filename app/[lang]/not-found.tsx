import Link from "next/link";
import { lang as rootLang } from "next/root-params";
import { buttonClass } from "@/components/ui";
import { getDictionary } from "@/lib/dictionary";
import { defaultLocale, hasLocale } from "@/lib/i18n";

export default async function NotFound() {
  const value = await rootLang();
  const lang = hasLocale(value) ? value : defaultLocale;
  const { common } = await getDictionary(lang);
  return (
    <main id="main" className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl">{common.notFound}</h1>
      <p className="text-muted">{common.notFoundText}</p>
      <Link href={`/${lang}`} className={buttonClass()}>{common.home}</Link>
    </main>
  );
}
