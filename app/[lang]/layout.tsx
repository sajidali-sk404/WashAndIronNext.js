import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Readex_Pro } from "next/font/google";
import { pageContext } from "@/lib/page";
import { direction } from "@/lib/i18n";
import "../globals.css";

const readex = Readex_Pro({ subsets: ["arabic", "latin"], weight: ["600", "700"], variable: "--font-readex" });
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "700"], variable: "--font-plex" });

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { t } = await pageContext(params);
  return {
    title: { default: t.meta.title, template: `%s | ${t.common.brand}` },
    description: t.meta.description,
  };
}

export const viewport: Viewport = { themeColor: "#0d1b36" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang, t } = await pageContext(params);
  return (
    <html lang={lang} dir={direction(lang)} className={`${readex.variable} ${plex.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:p-3">{t.common.skip}</a>
        {children}
      </body>
    </html>
  );
}
