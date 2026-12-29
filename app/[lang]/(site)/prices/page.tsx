import type { Metadata } from "next";
import Link from "next/link";
import { Garment } from "@/components/garment";
import { buttonClass, Empty } from "@/components/ui";
import { getCatalogue } from "@/features/catalogue/queries";
import { money } from "@/lib/format";
import { fill, nameOf } from "@/lib/i18n";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/prices">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.prices.title };
}

export default async function PricesPage({ params }: PageProps<"/[lang]/prices">) {
  const { lang, t } = await pageContext(params);
  const catalogue = await getCatalogue();
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pt-8">
      <h1 className="text-3xl">{t.prices.title}</h1>
      <p className="text-lg text-muted">{t.prices.text}</p>
      {!catalogue ? <Empty>{t.prices.none}</Empty> : (
        <>
          <ul className="space-y-3">
            {catalogue.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-4 rounded-3xl bg-white p-3">
                <Garment item={item} className="w-16" />
                <h2 className="min-w-24 flex-1 text-lg">{nameOf(item, lang)}</h2>
                <dl className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:min-w-96">
                  {catalogue.services.map((service) => (
                    <div key={service.id} className="rounded-2xl bg-page p-2 text-center">
                      <dt className="text-xs text-muted">{nameOf(service, lang)}</dt>
                      <dd className="font-bold">{item.prices[service.id] ? money(item.prices[service.id], lang) : <span className="font-normal text-muted">{t.common.notOffered}</span>}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="font-bold">{fill(t.prices.fee, { price: money(catalogue.deliveryFee, lang) })}</p>
          <p className="text-muted">{t.common.vat}</p>
          <Link href={`/${lang}/order`} className={buttonClass()}>{t.nav.order}</Link>
        </>
      )}
    </div>
  );
}
