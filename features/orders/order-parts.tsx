import { Garment } from "@/components/garment";
import { Badge, Row } from "@/components/ui";
import type { Dictionary } from "@/lib/dictionary";
import { dateTime, money } from "@/lib/format";
import { fill, type Locale, nameOf } from "@/lib/i18n";
import { type OrderStatus, stepsFor } from "@/lib/orders";
import type { OrderDetail, OrderItem } from "./queries";

export const conditionText = (code: string, t: Dictionary) => t.conditions[code as keyof Dictionary["conditions"]] ?? code;

/** A pickup photo, or a clear "counted, no photo" tile. Never a catalogue image in its place. */
export function ItemPhoto({ item, lang, t, className = "w-24" }: { item: OrderItem; lang: Locale; t: Dictionary; className?: string }) {
  const name = nameOf(item.item_types, lang);
  const [photo] = item.photos;
  if (photo) {
    return (
      <a href={photo} target="_blank" rel="noreferrer" className={`block flex-none ${className}`}>
        <img src={photo} alt={fill(t.common.photo, { name })} className="aspect-square w-full rounded-2xl bg-line object-cover" />
      </a>
    );
  }
  return (
    <span className={`relative block flex-none ${className}`}>
      <Garment item={{ name_en: item.item_types?.name_en ?? "", image_path: null }} className="w-full opacity-40" />
    </span>
  );
}

export function ItemRow({ item, lang, t, children }: { item: OrderItem; lang: Locale; t: Dictionary; children?: React.ReactNode }) {
  const open = item.issues.some((i) => !i.decision);
  return (
    <li className={`space-y-3 rounded-3xl p-3 ${open ? "bg-rose" : "bg-page"}`}>
      <div className="flex gap-4">
        <ItemPhoto item={item} lang={lang} t={t} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex justify-between gap-2">
            <strong className="text-lg">{nameOf(item.item_types, lang)}</strong>
            <span className={item.returned_at ? "text-muted line-through" : "font-bold"}>{money(item.unit_price_halalas, lang)}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {item.conditions.length === 0 && !item.condition_note && <Badge>{t.track.good}</Badge>}
            {item.conditions.map((code) => <Badge key={code} tone="error">{conditionText(code, t)}</Badge>)}
            {item.count_only && <Badge tone="blue">{t.track.countOnly}</Badge>}
            {item.returned_at && <Badge tone="blue">{t.track.returned}</Badge>}
            {open && <Badge tone="error">{t.issue.onHold}</Badge>}
          </div>
          {item.condition_note && <p className="text-muted">{item.condition_note}</p>}
        </div>
      </div>
      {children}
    </li>
  );
}

export function IssueFacts({ issue, t }: { issue: OrderItem["issues"][number]; t: Dictionary }) {
  return (
    <div className="space-y-2">
      <p className="font-bold">{t.kinds[issue.kind]}{issue.note && <span className="font-normal">: {issue.note}</span>}</p>
      {issue.photos.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {issue.photos.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              <img src={url} alt={fill(t.common.photo, { name: t.kinds[issue.kind] })} className="size-32 rounded-2xl bg-line object-cover" />
            </a>
          ))}
        </div>
      )}
      {issue.decision && <p className="text-muted">{t.issue[`decided_${issue.decision}`]}</p>}
    </div>
  );
}

export function Totals({ order, lang, t }: { order: OrderDetail; lang: Locale; t: Dictionary }) {
  return (
    <dl className="space-y-1">
      <Row label={t.common.subtotal}>{money(order.subtotal_halalas, lang)}</Row>
      <Row label={t.common.deliveryFee}>{money(order.delivery_fee_halalas, lang)}</Row>
      <Row label={t.common.total} strong>{money(order.total_halalas, lang)}</Row>
      {order.paid > 0 && <Row label={t.pay.paid}>{money(order.paid, lang)}</Row>}
      {order.refunds.map((refund) => (
        <Row key={refund.id} label={t.pay.refund}>{money(refund.amount_halalas, lang)} · {t.pay[`refund_${refund.status}`]}</Row>
      ))}
    </dl>
  );
}

export function Progress({ order, lang, names, label }: {
  order: OrderDetail; lang: Locale; names: Record<OrderStatus, string>; label: string;
}) {
  const steps = stepsFor(order.capture_route);
  const now = steps.indexOf(order.status);
  const times = new Map(order.events.map((e) => [e.to_status, e.created_at]));
  return (
    <ol aria-label={label} className="space-y-0">
      {steps.map((step, index) => {
        const done = now >= 0 && index <= now;
        return (
          <li key={step} aria-current={index === now ? "step" : undefined} className="relative flex gap-3 pb-4 last:pb-0">
            {index < steps.length - 1 && <span aria-hidden="true" className={`absolute start-[0.6875rem] top-6 h-full w-0.5 ${index < now ? "bg-blue" : "bg-line"}`} />}
            <span aria-hidden="true" className={`relative mt-0.5 size-6 flex-none rounded-full border-4 ${index === now ? "border-blue bg-lime" : done ? "border-blue bg-blue" : "border-line bg-white"}`} />
            <span className={index === now ? "font-bold" : done ? "" : "text-muted"}>
              {names[step]}
              {done && times.get(step) && <span className="block text-sm font-normal text-muted">{dateTime(times.get(step)!, lang)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
