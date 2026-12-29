"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";

/** Same page in the other language. The choice is remembered for the next visit. */
export function LanguageLink({ lang, label, className = "" }: { lang: Locale; label: string; className?: string }) {
  const other = lang === "ar" ? "en" : "ar";
  const path = usePathname().replace(/^\/(ar|en)/, `/${other}`);
  return (
    <a href={path} hrefLang={other} lang={other} className={className}
      onClick={() => { document.cookie = `lang=${other}; path=/; max-age=31536000; samesite=lax`; }}>
      {label}
    </a>
  );
}

export function NavLink({ href, exact = false, children, className = "" }: {
  href: string; exact?: boolean; children: React.ReactNode; className?: string;
}) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-11 items-center rounded-full px-3 font-bold whitespace-nowrap sm:px-4 aria-[current=page]:bg-lime aria-[current=page]:text-navy ${className}`}>
      {children}
    </Link>
  );
}
