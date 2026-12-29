import type { Metadata } from "next";
import Link from "next/link";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, Button, buttonClass, Empty, inputClass, Ltr } from "@/components/ui";
import { listOrders } from "@/features/dashboard/queries";
import { businessOf } from "@/features/business/queries";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { day, money } from "@/lib/format";
import { nameOf } from "@/lib/i18n";
import { doorSteps, type OrderStatus } from "@/lib/orders";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.dash.orders };
}

const statuses: OrderStatus[] = [...doorSteps, "cancelled"];

export default async function OrdersPage({ params, searchParams }: PageProps<"/[lang]/dashboard">) {
  const { lang, t } = await pageContext(params);
  await requireRole(lang, "/dashboard", ...access.orders);
  const query = await searchParams;
  const status = statuses.find((s) => s === query.status);
  const all = query.status === "all";
  const search = typeof query.q === "string" ? query.q.slice(0, 40) : "";
  const page = Math.max(0, Math.min(1000, Math.trunc(Number(query.page)) || 0));
  const { orders, more } = await listOrders({ status, open: !all && !search, search, page });
  const { dash, staffStatus, track } = t;
  const link = (values: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ status: query.status as string | undefined, q: search || undefined, ...values })) if (value) next.set(key, String(value));
    const text = next.toString();
    return `/${lang}/dashboard${text ? `?${text}` : ""}`;
  };
  const tabs = [
    { text: dash.open, href: `/${lang}/dashboard`, active: !status && !all && !search },
    { text: dash.all, href: `/${lang}/dashboard?status=all`, active: all },
    ...statuses.map((s) => ({ text: staffStatus[s], href: `/${lang}/dashboard?status=${s}`, active: status === s })),
  ];

  return (
    <div className="space-y-5">
      <LiveRefresh seconds={30} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">{dash.orders}</h1>
        <form className="flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" type="search" defaultValue={search} aria-label={dash.search} placeholder={dash.search} className={`${inputClass} w-48`} />
          <Button type="submit" look="quiet">{dash.find}</Button>
        </form>
      </div>
      <nav aria-label={dash.state} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {tabs.map((tab) => (
          <Link key={tab.href} href={tab.href} aria-current={tab.active ? "true" : undefined}
            className="inline-flex min-h-11 items-center rounded-full bg-white px-4 font-bold whitespace-nowrap aria-[current=true]:bg-blue aria-[current=true]:text-white">{tab.text}</Link>
        ))}
      </nav>
      {!orders.length ? <Empty>{dash.none}</Empty> : (
        <ul className="space-y-2">
          {orders.map((order) => {
            const held = order.item_issues.filter((i) => !i.decision).length;
            return (
              <li key={order.id}>
                <Link href={`/${lang}/dashboard/orders/${order.id}`} className="grid gap-x-6 gap-y-1 rounded-3xl border-2 border-transparent bg-white p-4 hover:border-blue sm:grid-cols-2 lg:grid-cols-[8rem_1.4fr_1.4fr_1fr_auto] lg:items-center">
                  <strong className="text-lg"><Ltr>{order.order_number}</Ltr></strong>
                  <span><span className="block font-bold">{businessOf(order.business)?.name ?? order.profiles?.full_name ?? dash.noDetails}</span><span className="text-sm text-muted">{nameOf(order.branches, lang)}</span></span>
                  <span className="text-muted">{nameOf(order.services, lang)}<span className="block text-sm">{track.pickup}: {day(order.pickup_date, lang)}</span></span>
                  <span className="font-bold">{money(order.total_halalas, lang)}</span>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge tone={order.status === "cancelled" ? "plain" : "lime"}>{staffStatus[order.status]}</Badge>
                    {businessOf(order.business) && <Badge tone="blue">{t.business.badge}</Badge>}
                    {held > 0 && <Badge tone="error">{t.issue.onHold}</Badge>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {(page > 0 || more) && (
        <div className="flex justify-between">
          {page > 0 ? <Link className={buttonClass("quiet")} href={link({ page: page - 1 })}>{dash.prev}</Link> : <span />}
          {more && <Link className={buttonClass("quiet")} href={link({ page: page + 1 })}>{dash.nextPage}</Link>}
        </div>
      )}
    </div>
  );
}
