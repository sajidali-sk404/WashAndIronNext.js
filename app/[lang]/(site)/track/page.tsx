import type { Metadata } from "next";
import Link from "next/link";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, buttonClass, Empty, Ltr } from "@/components/ui";
import { TrackForm } from "@/features/orders/track-form";
import { getMyOrders } from "@/features/orders/queries";
import { businessOf } from "@/features/business/queries";
import { getUserId } from "@/lib/auth/require-role";
import { day, money } from "@/lib/format";
import { fill, nameOf } from "@/lib/i18n";
import { isOpen } from "@/lib/orders";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/track">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.track.title };
}

export default async function TrackPage({ params }: PageProps<"/[lang]/track">) {
  const { lang, t } = await pageContext(params);
  const userId = await getUserId();
  if (!userId) {
    const { track, auth, status, errors, common } = t;
    return (
      <div className="mx-auto max-w-md space-y-5 px-4 pt-8">
        <h1 className="text-3xl">{track.guestTitle}</h1>
        <p className="text-muted">{track.guestText}</p>
        <TrackForm lang={lang} t={{ track, auth, status, errors, common }} />
        <Link href={`/${lang}/login?next=/${lang}/track`} className={buttonClass("quiet", "w-full")}>{track.signIn}</Link>
      </div>
    );
  }
  const orders = await getMyOrders(userId);
  const groups = [
    { title: t.track.open, list: orders.filter((o) => isOpen(o.status)) },
    { title: t.track.past, list: orders.filter((o) => !isOpen(o.status)) },
  ].filter((group) => group.list.length);
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pt-8">
      <LiveRefresh />
      <h1 className="text-3xl">{t.track.title}</h1>
      {!orders.length && (
        <>
          <Empty>{t.track.empty}</Empty>
          <Link href={`/${lang}/order`} className={buttonClass()}>{t.nav.order}</Link>
        </>
      )}
      {groups.map((group) => (
        <section key={group.title} className="space-y-3">
          <h2 className="text-xl">{group.title}</h2>
          <ul className="space-y-3">
            {group.list.map((order) => {
              const waiting = order.status === "awaiting_confirmation" || order.item_issues.some((i) => !i.decision);
              return (
                <li key={order.id}>
                  <Link href={`/${lang}/track/${order.id}`} aria-label={fill(t.track.view, { number: order.order_number })}
                    className="block space-y-2 rounded-3xl border-2 border-transparent bg-white p-5 hover:border-blue">
                    <span className="flex items-center justify-between gap-3">
                      <strong className="text-lg"><Ltr>{order.order_number}</Ltr></strong>
                      <Badge tone={waiting ? "error" : isOpen(order.status) ? "lime" : "plain"}>{waiting ? t.track.needsYou : t.status[order.status]}</Badge>
                    </span>
                    <span className="flex justify-between gap-3 text-muted">
                      <span>{businessOf(order.business) && `${t.business.badge} · `}{nameOf(order.services, lang)} · {day(order.pickup_date, lang)}</span>
                      <span>{money(order.total_halalas, lang)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
