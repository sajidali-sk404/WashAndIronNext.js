import type { Metadata } from "next";
import Link from "next/link";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, buttonClass, Ltr } from "@/components/ui";
import { getCatalogue } from "@/features/catalogue/queries";
import { FloorOrderView } from "@/features/floor/floor-order";
import { getFloorOrder } from "@/features/floor/queries";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { nameOf } from "@/lib/i18n";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/floor/[id]">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.floor.title };
}

export default async function FloorOrderPage({ params }: PageProps<"/[lang]/floor/[id]">) {
  const { lang, t } = await pageContext(params);
  const { id } = await params;
  const staff = await requireRole(lang, `/floor/${id}`, ...access.floor);
  const [order, catalogue] = await Promise.all([getFloorOrder(id), getCatalogue()]);
  const { floor, common, errors, conditions, kinds, issue, track } = t;
  return (
    <div className="space-y-5">
      <LiveRefresh orderId={id} seconds={20} />
      <header className="flex flex-wrap items-center gap-3">
        <Link href={`/${lang}/floor`} className={buttonClass("quiet")}>{common.back}</Link>
        <h1 className="text-3xl"><Ltr>{order.order_number}</Ltr></h1>
        <Badge tone="lime">{t.staffStatus[order.status]}</Badge>
        <span className="text-muted">{nameOf(catalogue?.services.find((s) => s.id === order.service_id), lang)}</span>
      </header>
      <FloorOrderView order={order} lang={lang} canPhotograph={staff.role === "laundry_staff"}
        types={catalogue?.items.filter((i) => i.prices[order.service_id]) ?? []}
        t={{ floor, common, errors, conditions, kinds, issue, track }} />
    </div>
  );
}
