import type { Metadata } from "next";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, Card, Ltr, Row } from "@/components/ui";
import { AnswerComplaint, StaffAction } from "@/features/dashboard/panels";
import { namesOf } from "@/features/dashboard/queries";
import { CancelOrder } from "@/features/orders/customer-panels";
import { IssueFacts, ItemRow, Totals } from "@/features/orders/order-parts";
import { addressText, mapLink, getOrder } from "@/features/orders/queries";
import { businessOf } from "@/features/business/queries";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { clock, dateTime, day, money, showPhone } from "@/lib/format";
import { nameOf } from "@/lib/i18n";
import { canCancel } from "@/lib/orders";
import { pageContext } from "@/lib/page";
import { getCustomer } from "@/features/dashboard/customer";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/orders/[id]">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.dash.number };
}

export default async function StaffOrderPage({ params }: PageProps<"/[lang]/dashboard/orders/[id]">) {
  const { lang, t } = await pageContext(params);
  const { id } = await params;
  const staff = await requireRole(lang, `/dashboard/orders/${id}`, ...access.orders);
  const order = await getOrder(id);
  const [customer, names] = await Promise.all([
    getCustomer(order.customer_id),
    namesOf([...order.events.map((e) => e.actor_id), ...order.rider_jobs.map((j) => j.rider_id)]),
  ]);
  const business = businessOf(order.business);
  const { dash, track, dispatch, complaint, errors, common, staffStatus, pay } = t;
  // A dispatcher moves orders; items, money and complaints belong to the manager.
  const manages = staff.role !== "dispatcher";
  const canCash = manages && order.payment_method === "cash" && order.due > 0 && ["ready", "out_for_delivery"].includes(order.status);
  const invoice = order.invoices.find((i) => i.kind === "invoice");
  const canInvoice = !invoice && order.confirmations.length > 0 && !["cancelled", "itemizing", "awaiting_confirmation"].includes(order.status);

  return (
    <div className="space-y-5">
      <LiveRefresh orderId={order.id} />
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl"><Ltr>{order.order_number}</Ltr></h1>
        <Badge tone="lime">{staffStatus[order.status]}</Badge>
        <span className="text-muted">{nameOf(order.branches, lang)}</span>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          {manages && (
            <Card className="space-y-4">
              <h2 className="text-xl">{track.items}</h2>
              {!order.items.length && <p className="text-muted">{track.notCounted}</p>}
              <ul className="space-y-3">
                {order.items.map((item) => (
                  <ItemRow key={item.id} item={item} lang={lang} t={t}>
                    {item.issues.map((issue) => <div key={issue.id} className="rounded-2xl bg-white p-4"><IssueFacts issue={issue} t={t} /></div>)}
                  </ItemRow>
                ))}
              </ul>
              <Totals order={order} lang={lang} t={t} />
              <div className="flex flex-wrap gap-2">
                {canCash && <StaffAction kind="cash" id={order.id} label={`${dash.recordCash}: ${money(order.due, lang)}`} errors={errors} />}
                {canInvoice && <StaffAction kind="invoice" id={order.id} label={dash.requestInvoice} errors={errors} />}
                {order.refunds.filter((r) => r.status === "pending" && r.payments?.method === "cash").map((refund) => (
                  <StaffAction key={refund.id} kind="refund" id={refund.id} label={`${dash.recordRefund}: ${money(refund.amount_halalas, lang)}`} errors={errors} />
                ))}
              </div>
              {order.invoices.length > 0 && (
                <dl>{order.invoices.map((i) => (
                  <Row key={i.id} label={i.kind === "invoice" ? dash.invoice : dash.creditNote}>{money(i.amount_halalas, lang)} · {dash[`invoice_${i.status}`]}</Row>
                ))}</dl>
              )}
            </Card>
          )}
          {manages && order.complaints.length > 0 && (
            <Card className="space-y-4">
              <h2 className="text-xl">{dash.complaints}</h2>
              {order.complaints.map((c) => (
                <div key={c.id} className="space-y-2 rounded-2xl bg-page p-4">
                  <p>{c.message}</p>
                  {c.closed_at ? <p className="text-muted">{complaint.answer}: {c.response}</p> : <AnswerComplaint id={c.id} t={{ complaint, dash, errors }} />}
                </div>
              ))}
            </Card>
          )}
          <Card className="space-y-3">
            <h2 className="text-xl">{dash.history}</h2>
            <ol className="space-y-2">
              {order.events.map((event) => (
                <li key={event.seq} className="flex flex-wrap justify-between gap-x-4 border-b border-line pb-2 last:border-0">
                  <span><strong>{staffStatus[event.to_status]}</strong>{event.note && <span className="block text-muted">{event.note}</span>}</span>
                  <span className="text-muted">{names.get(event.actor_id ?? "") || dash.system} · {dateTime(event.created_at, lang)}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <dl className="space-y-3">
              {business && <Row label={t.business.badge}>{business.name}</Row>}
              {business && <Row label={t.business.cr}><Ltr>{business.cr_number}</Ltr></Row>}
              {business?.vat_number && <Row label={t.business.vat}><Ltr>{business.vat_number}</Ltr></Row>}
              <Row label={dash.customer}>{customer?.full_name ?? dash.noDetails}</Row>
              {customer?.phone && <Row label={t.auth.phone}><a className="font-bold text-blue underline" href={`tel:${customer.phone}`}><Ltr>{showPhone(customer.phone)}</Ltr></a></Row>}
              <Row label={track.address}>{addressText(order.address, lang === "ar" ? "، " : ", ") || track.noAddress}</Row>
              {mapLink(order.address) && <Row label={t.map.pinned}><a className="font-bold text-blue underline" href={mapLink(order.address)!} target="_blank" rel="noreferrer">{t.map.open}</a></Row>}
              {order.notes && <Row label={t.order.notes}>{order.notes}</Row>}
              <Row label={track.service}>{nameOf(order.services, lang)}</Row>
              <Row label={track.pickup}>{day(order.pickup_date, lang)}{order.time_slots && <><br />{clock(order.time_slots.starts_at, lang)} – {clock(order.time_slots.ends_at, lang)}</>}</Row>
              <Row label={pay.title}>{order.payment_method === "cash" ? t.order.cash : t.order.online}</Row>
              {order.rider_jobs.filter((j) => j.status !== "cancelled").map((job) => (
                <Row key={job.kind} label={job.kind === "pickup" ? `${dash.rider}: ${dash.pickup}` : `${dash.rider}: ${dispatch.deliveryJob}`}>{names.get(job.rider_id) || dash.noRider}</Row>
              ))}
              {order.cancel_reason && <Row label={dash.cancelReason}>{order.cancel_reason}</Row>}
            </dl>
          </Card>
          {canCancel(order.status, order.capture_route) && <CancelOrder orderId={order.id} askReason t={{ track, dash, common, errors }} />}
        </div>
      </div>
    </div>
  );
}
