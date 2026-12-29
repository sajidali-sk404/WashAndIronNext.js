import type { Metadata } from "next";
import Link from "next/link";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, Empty, Ltr } from "@/components/ui";
import { AssignRider, StaffAction } from "@/features/dashboard/panels";
import { dispatchBoard, type ListedOrder } from "@/features/dashboard/queries";
import { addressText } from "@/features/orders/queries";
import { businessOf } from "@/features/business/queries";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { clock, day } from "@/lib/format";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/dispatch">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.dispatch.title };
}

export default async function DispatchPage({ params }: PageProps<"/[lang]/dashboard/dispatch">) {
  const { lang, t } = await pageContext(params);
  await requireRole(lang, "/dashboard/dispatch", ...access.dispatch);
  const { orders, riders } = await dispatchBoard();
  const { dispatch, staffStatus, dash, errors } = t;
  const active = (order: ListedOrder, kind: "pickup" | "delivery") =>
    order.rider_jobs.find((j) => j.kind === kind && j.status === "active")?.rider_id ?? null;

  const columns = [
    { title: dispatch.pickups, kind: "pickup" as const, list: orders.filter((o) => o.status === "booked") },
    { title: dispatch.deliveries, kind: "delivery" as const, list: orders.filter((o) => o.status === "ready") },
    { title: dispatch.road, kind: null, list: orders.filter((o) => o.status === "out_for_delivery" || active(o, "pickup")) },
  ];
  return (
    <div className="space-y-5">
      <LiveRefresh seconds={30} />
      <h1 className="text-3xl">{dispatch.title}</h1>
      <div className="grid items-start gap-5 lg:grid-cols-3">
        {columns.map((column) => (
          <section key={column.title} className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl">{column.title} <Badge>{column.list.length}</Badge></h2>
            {!column.list.length && <Empty>{dispatch.none}</Empty>}
            {column.list.map((order) => {
              const kind = column.kind ?? (order.status === "rider_assigned" ? "pickup" : order.status === "out_for_delivery" ? "delivery" : null);
              const rider = kind ? active(order, kind) : active(order, "pickup");
              return (
                <article key={order.id} className="space-y-3 rounded-3xl bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link className="text-lg font-bold text-blue underline underline-offset-4" href={`/${lang}/dashboard/orders/${order.id}`}><Ltr>{order.order_number}</Ltr></Link>
                    {!column.kind && <Badge tone="lime">{staffStatus[order.status]}</Badge>}
                  </div>
                  {businessOf(order.business) && <p><Badge tone="blue">{t.business.badge}: {businessOf(order.business)!.name}</Badge></p>}
                  <p><strong>{order.profiles?.full_name ?? dash.noDetails}</strong><span className="block text-muted">{addressText(order.address, lang === "ar" ? "، " : ", ")}</span></p>
                  {kind === "pickup" && <p className="text-muted">{day(order.pickup_date, lang)}{order.time_slots && ` · ${clock(order.time_slots.starts_at, lang)}`}</p>}
                  {kind ? (
                    <AssignRider key={rider ?? "none"} orderId={order.id} kind={kind} current={rider} riders={riders.filter((r) => r.branchId === order.branch_id)} t={{ dispatch, errors }} />
                  ) : <p className="text-muted">{riders.find((r) => r.id === rider)?.name}</p>}
                  {order.status === "ready" && rider && <StaffAction kind="sendOut" id={order.id} label={dispatch.send} look="lime" errors={errors} />}
                </article>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
