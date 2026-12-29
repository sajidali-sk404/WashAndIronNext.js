import type { Metadata } from "next";
import Link from "next/link";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, Ltr } from "@/components/ui";
import { FloorSearch } from "@/features/floor/floor-search";
import { getQueue } from "@/features/floor/queries";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { fill } from "@/lib/i18n";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/floor">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.floor.title };
}

export default async function FloorPage({ params }: PageProps<"/[lang]/floor">) {
  const { lang, t } = await pageContext(params);
  await requireRole(lang, "/floor", ...access.floor);
  const queue = await getQueue();
  const { floor } = t;
  const at = (door: string[], laundry: string[]) =>
    queue.filter((o) => (o.capture_route === "laundry" ? laundry : door).includes(o.status) && o.capture_route);
  const columns = [
    { title: floor.arriving, list: at(["confirmed"], ["rider_assigned"]) },
    { title: floor.toList, list: at([], ["received", "itemizing"]) },
    { title: floor.waiting, list: at([], ["awaiting_confirmation"]) },
    { title: floor.toClean, list: at(["received"], ["confirmed"]) },
    { title: floor.cleaning, list: at(["processing"], ["processing"]) },
    { title: floor.done, list: at(["ready"], ["ready"]) },
  ];
  return (
    <div className="space-y-6">
      <LiveRefresh seconds={15} />
      <h1 className="text-3xl">{floor.title}</h1>
      <FloorSearch lang={lang} t={floor} orders={queue.map((o) => ({ id: o.order_id, number: o.order_number }))} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {columns.map((column) => (
          <section key={column.title} className="space-y-3 rounded-3xl bg-white p-4">
            <h2 className="flex items-center justify-between text-xl">{column.title} <Badge tone={column.list.length ? "lime" : "plain"}>{column.list.length}</Badge></h2>
            {!column.list.length && <p className="text-muted">{floor.none}</p>}
            <ul className="space-y-2">
              {column.list.map((order) => (
                <li key={order.order_id}>
                  <Link href={`/${lang}/floor/${order.order_id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-2xl bg-page px-4 py-2 hover:bg-sky">
                    <strong className="text-lg"><Ltr>{order.order_number}</Ltr></strong>
                    <span className="flex items-center gap-2">
                      {order.items_count > 0 && <span className="text-muted">{fill(t.common.items, { count: order.items_count })}</span>}
                      {order.open_issues > 0 && <Badge tone="error">{fill(floor.holds, { count: order.open_issues })}</Badge>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
