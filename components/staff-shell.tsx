import Link from "next/link";
import { LanguageLink, NavLink } from "@/components/site-chrome";
import type { Staff } from "@/lib/auth/require-role";
import type { Dictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import { staffPages } from "@/lib/auth/staff-pages";

/** Shows only the pages this role can open. Each page checks the role again. */
export function StaffShell({ staff, lang, t, children }: { staff: Staff; lang: Locale; t: Dictionary; children: React.ReactNode }) {
  return (
    <>
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
          <strong className="font-heading text-lg">{t.common.brand}</strong>
          <span className="rounded-full bg-blue px-3 py-0.5 text-sm font-bold">{t.roles[staff.role]}</span>
          <Link href={`/${lang}`} className="ms-auto inline-flex min-h-11 items-center px-2 underline underline-offset-4">{t.nav.site}</Link>
          <LanguageLink lang={lang} label={t.common.language} className="inline-flex min-h-11 items-center px-2 font-bold underline underline-offset-4" />
          <nav aria-label={t.dash.menu} className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4">
            {staffPages.filter((page) => page.roles.includes(staff.role)).map((page) => (
              <NavLink key={page.path} href={`/${lang}${page.path}`} exact={page.exact}>{t.dash[page.key]}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}
