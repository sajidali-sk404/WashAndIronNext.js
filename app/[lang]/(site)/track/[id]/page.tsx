import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, Card, Ltr, Notice, Row } from "@/components/ui";
import { getCatalogue } from "@/features/catalogue/queries";
import { ApprovePanel, CancelOrder, ComplaintForm, DeliveryCode, IssueDecision, OrderAgain, PayNow } from "@/features/orders/customer-panels";
import { IssueFacts, ItemRow, Progress, Totals } from "@/features/orders/order-parts";
import { addressText, getOrder } from "@/features/orders/queries";
import { requireUser } from "@/lib/auth/require-role";
import { clock, dateTime, day, money } from "@/lib/format";
import { fill, nameOf } from "@/lib/i18n";
import { canCancel, isOpen } from "@/lib/orders";
import { pageContext } from "@/lib/page";
import { onlinePaymentEnabled } from "@/lib/payments";

export async function generateMetadata({ params }: PageProps<"/[lang]/track/[id]">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.track.title };
}

type Estimate = { item_type_id: string; quantity: number; unit_price_halalas: number }[];

export default async function OrderPage({ params }: PageProps<"/[lang]/track/[id]">) {
  const { lang, t } = await pageContext(params);
  const { id } = await params;
  const userId = await requireUser(lang, `/track/${id}`);
  const order = await getOrder(id);
  // Staff see orders in the dashboard; this page is for the customer who owns it.
  if (order.customer_id !== userId) notFound();
  const catalogue = await getCatalogue();

  const { approve, issue, delivery, pay, complaint, track, dash, common, errors } = t;
  const estimate = order.estimate as Estimate;
  const estimated = estimate.reduce((sum, line) => sum + line.quantity, 0);
  const counted = order.items.filter((i) => !i.returned_at).length;
  const awaiting = order.status === "awaiting_confirmation";
  const approval = order.confirmations.find((c) => c.revision === order.confirmed_revision);
  const showItems = order.items.length > 0 && order.status !== "itemizing" && order.status !== "cancelled";
  const approved = !["booked", "rider_assigned", "itemizing", "awaiting_confirmation", "cancelled"].includes(order.status) && Boolean(approval);

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 pt-8">
      <LiveRefresh orderId={order.id} />
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl"><Ltr>{order.order_number}</Ltr></h1>
        <Badge tone={awaiting ? "error" : "lime"}>{t.status[order.status]}</Badge>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          {(order.status === "ready" || order.status === "out_for_delivery") && (
            <Card className="space-y-3 bg-lime">
              <h2 className="text-xl">{delivery.title}</h2>
              <DeliveryCode orderId={order.id} t={{ delivery, common, errors }} />
            </Card>
          )}

          <Card className="space-y-4">
            <h2 className="text-xl">{awaiting ? approve.title : showItems ? track.items : track.estimate}</h2>
            {awaiting && <p className="text-muted">{approve.text}</p>}
            {awaiting && (
              <Notice tone={estimated === counted ? "good" : "info"}>
                {fill(estimated === counted ? approve.same : approve.compare, { estimate: estimated, actual: counted })}
              </Notice>
            )}
            {showItems ? (
              <ul className="space-y-3">
                {order.items.map((item) => (
                  <ItemRow key={item.id} item={item} lang={lang} t={t}>
                    {item.issues.map((problem) => (
                      <div key={problem.id} className="space-y-3 rounded-2xl bg-white p-4">
                        {!problem.decision && <h3 className="text-lg text-error">{issue.title}</h3>}
                        <IssueFacts issue={problem} t={t} />
                        {!problem.decision && <IssueDecision issueId={problem.id} t={{ issue, common, errors }} />}
                      </div>
                    ))}
                  </ItemRow>
                ))}
              </ul>
            ) : (
              <>
                <ul className="space-y-1">
                  {estimate.map((line) => (
                    <li key={line.item_type_id} className="flex justify-between gap-3">
                      <span>{nameOf(catalogue?.items.find((i) => i.id === line.item_type_id), lang)} × {line.quantity}</span>
                      <span>{money(line.quantity * line.unit_price_halalas, lang)}</span>
                    </li>
                  ))}
                </ul>
                {isOpen(order.status) && <p className="text-muted">{track.notCounted}</p>}
              </>
            )}
            <hr className="border-line" />
            {showItems ? <Totals order={order} lang={lang} t={t} /> : (
              <dl className="space-y-1">
                <Row label={common.deliveryFee}>{money(order.delivery_fee_halalas, lang)}</Row>
                <Row label={track.estimate} strong>{money(order.estimated_total_halalas, lang)}</Row>
              </dl>
            )}
            {awaiting && <ApprovePanel key={order.items_revision} orderId={order.id} revision={order.items_revision} total={order.total_halalas} lang={lang} t={{ approve, common, errors }} />}
            {approved && approval && <p className="text-muted">{fill(approve.done, { date: dateTime(approval.created_at, lang) })}</p>}
          </Card>

          {approved && order.due > 0 && (
            <Card className="space-y-3">
              <h2 className="text-xl">{pay.title}</h2>
              <dl><Row label={pay.due} strong>{money(order.due, lang)}</Row></dl>
              {order.payment_method === "cash" ? <p className="text-muted">{pay.cashNote}</p>
                : onlinePaymentEnabled() ? <PayNow key={order.due} orderId={order.id} due={order.due} lang={lang} t={{ pay, common, errors }} />
                : <p className="text-muted">{pay.unavailable}</p>}
            </Card>
          )}

          {order.status !== "booked" && (
            <Card className="space-y-4">
              <h2 className="text-xl">{complaint.title}</h2>
              {order.complaints.map((c) => (
                <div key={c.id} className="space-y-1 rounded-2xl bg-page p-4">
                  <p>{c.message}</p>
                  <p className="text-muted">{c.response ? `${complaint.answer}: ${c.response}` : complaint.waiting}</p>
                </div>
              ))}
              <ComplaintForm orderId={order.id} t={{ complaint, common, errors }} />
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card>
            <dl className="space-y-3">
              <Row label={track.service}>{nameOf(order.services, lang)}</Row>
              <Row label={track.pickup}>{day(order.pickup_date, lang)}{order.time_slots && <><br />{clock(order.time_slots.starts_at, lang)} – {clock(order.time_slots.ends_at, lang)}</>}</Row>
              <Row label={track.address}>{addressText(order.address, lang === "ar" ? "، " : ", ") || track.noAddress}</Row>
            </dl>
          </Card>
          {order.status !== "cancelled" && (
            <Card className="space-y-4">
              <h2 className="text-xl">{track.progress}</h2>
              <Progress order={order} lang={lang} names={t.status} label={track.progress} />
            </Card>
          )}
          <div className="flex flex-wrap gap-2">
            {!isOpen(order.status) && <OrderAgain business={Boolean(order.business)} lang={lang} serviceId={order.service_id} label={track.again} items={Object.fromEntries(estimate.map((l) => [l.item_type_id, l.quantity]))} />}
            {canCancel(order.status, order.capture_route) && <CancelOrder orderId={order.id} t={{ track, dash, common, errors }} />}
          </div>
        </div>
      </div>
    </div>
  );
}
