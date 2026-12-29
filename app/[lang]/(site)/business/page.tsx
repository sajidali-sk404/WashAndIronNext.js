import type { Metadata } from "next";
import Link from "next/link";
import { Badge, buttonClass, Card, Empty, Ltr } from "@/components/ui";
import { getProfile, missingFrom } from "@/features/account/queries";
import { BusinessForm } from "@/features/business/business-form";
import { businessOf, getBusiness } from "@/features/business/queries";
import { getMyOrders } from "@/features/orders/queries";
import { day, money } from "@/lib/format";
import { fill, nameOf } from "@/lib/i18n";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/business">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.business.more };
}

/** The business side of the site: its own sign-in, details, basket and orders. */
export default async function BusinessPage({ params }: PageProps<"/[lang]/business">) {
  const { lang, t } = await pageContext(params);
  const { business: text, common, errors } = t;
  const profile = await getProfile();
  const ready = profile && !missingFrom(profile);
  const [business, orders] = ready ? await Promise.all([getBusiness(), getMyOrders(profile.id)]) : [null, []];
  const own = orders.filter((order) => businessOf(order.business));

  return (
    <>
      <section className="bg-navy py-10 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 md:grid-cols-[1.2fr_1fr]">
          <div className="space-y-5">
            <h1 className="text-3xl leading-snug md:text-5xl md:leading-snug">{business?.name ?? text.title}</h1>
            {!business && <p className="max-w-xl text-lg">{text.text}</p>}
            <div className="flex flex-wrap gap-3">
              <Link href={`/${lang}/business/order`} className={buttonClass("lime")}>{text.start}</Link>
              {!ready && <Link href={`/${lang}/login?next=/${lang}/business`} className={buttonClass("outline")}>{text.enter}</Link>}
            </div>
          </div>
          {!business && (
            <ul className="space-y-3 rounded-[2rem] bg-blue p-6 text-lg font-bold">
              {[text.b1, text.b2, text.b3, text.b4].map((line) => (
                <li key={line} className="flex gap-3"><span aria-hidden="true" className="mt-2.5 size-3 flex-none rounded-full bg-lime" />{line}</li>
              ))}
            </ul>
          )}
        </div>
      </section>
      {ready && (
        <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 pt-8 lg:grid-cols-[1.4fr_1fr]">
          <section className="space-y-3">
            <h2 className="text-2xl">{text.orders}</h2>
            {!own.length && <Empty>{text.none}</Empty>}
            <ul className="space-y-3">
              {own.map((order) => (
                <li key={order.id}>
                  <Link href={`/${lang}/track/${order.id}`} aria-label={fill(t.track.view, { number: order.order_number })}
                    className="block space-y-2 rounded-3xl border-2 border-transparent bg-white p-5 hover:border-blue">
                    <span className="flex items-center justify-between gap-3"><strong className="text-lg"><Ltr>{order.order_number}</Ltr></strong><Badge tone="lime">{t.status[order.status]}</Badge></span>
                    <span className="flex justify-between gap-3 text-muted"><span>{nameOf(order.services, lang)} · {day(order.pickup_date, lang)}</span><span>{money(order.total_halalas, lang)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <Card className="space-y-4">
            <h2 className="text-xl">{text.details}</h2>
            <p className="text-muted">{text.detailsText}</p>
            <BusinessForm business={business} t={{ business: text, common, errors }} />
          </Card>
        </div>
      )}
    </>
  );
}
