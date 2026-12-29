"use client";
import { useState } from "react";
import { Badge, Button, Card, Field, inputClass, Ltr, Notice, Row } from "@/components/ui";
import { useAction } from "@/components/use-action";
import { useHydrated } from "@/components/use-hydrated";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { dateTime, day } from "@/lib/format";
import { type Locale, nameOf } from "@/lib/i18n";
import { stepsFor } from "@/lib/orders";
import { type Tracked, trackOrder } from "./track-action";

/** Progress by order number and mobile number. Anything personal needs sign-in. */
export function TrackForm({ lang, t }: { lang: Locale; t: Pick<Dictionary, "track" | "auth" | "status" | "errors" | "common"> }) {
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Tracked | null>(null);
  const { pending, code, run } = useAction();
  const { track } = t;
  const hydrated = useHydrated();
  const steps = order ? stepsFor(order.capture_route) : [];
  const now = order ? steps.indexOf(order.status) : -1;
  return (
    <div className="space-y-5">
      <Card>
        <form noValidate className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          const result = await run(() => trackOrder(number, phone));
          setOrder(result.ok ? result.data : null);
        }}>
          <Field label={track.number}>
            <input className={inputClass} dir="ltr" placeholder="WI-1001" autoComplete="off" maxLength={20} disabled={!hydrated} value={number} onChange={(e) => setNumber(e.target.value)} />
          </Field>
          <Field label={t.auth.phone}>
            <input className={inputClass} dir="ltr" type="tel" autoComplete="tel" placeholder="05XXXXXXXX" maxLength={20} disabled={!hydrated} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
          <Button type="submit" className="w-full" disabled={pending || !hydrated}>{pending ? t.common.working : track.find}</Button>
        </form>
      </Card>
      {order && (
        <Card className="space-y-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl"><Ltr>{order.order_number}</Ltr></h2>
            <Badge tone={order.status === "cancelled" ? "plain" : "lime"}>{t.status[order.status]}</Badge>
          </div>
          {order.status !== "cancelled" && (
            <ol aria-label={track.progress} className="flex gap-1">
              {steps.map((step, index) => (
                <li key={step} aria-current={index === now ? "step" : undefined} className={`h-2 flex-1 rounded-full ${index <= now ? "bg-blue" : "bg-line"}`}>
                  <span className="sr-only">{t.status[step]}</span>
                </li>
              ))}
            </ol>
          )}
          <dl className="space-y-2">
            <Row label={track.service}>{nameOf(order.service, lang)}</Row>
            <Row label={track.pickup}>{day(order.pickup_date, lang)}</Row>
            <Row label={track.updated}>{dateTime(order.updated_at, lang)}</Row>
          </dl>
          {order.status === "awaiting_confirmation" && <Notice>{track.signInToApprove}</Notice>}
        </Card>
      )}
    </div>
  );
}
