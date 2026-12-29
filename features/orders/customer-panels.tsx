"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, inputClass, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { money } from "@/lib/format";
import { fill, type Locale } from "@/lib/i18n";
import { saveBasket } from "../basket/store";
import { cancelOrder, confirmOrder, decideIssue, fileComplaint, issueDeliveryCode, payInTestMode, requestCorrection } from "./actions";

type T<K extends keyof Dictionary> = Pick<Dictionary, K | "errors" | "common">;
const Problem = ({ code, t }: { code: string | null; t: T<never> }) =>
  code ? <Notice tone="error">{errorText(code, t.errors)}</Notice> : null;

/** Approves exactly the revision shown on this page. */
export function ApprovePanel({ orderId, revision, total, lang, t }: { orderId: string; revision: number; total: number; lang: Locale; t: T<"approve"> }) {
  const router = useRouter();
  const { pending, code, run } = useAction();
  const [wrong, setWrong] = useState(false);
  const [note, setNote] = useState("");
  return (
    <div className="space-y-3">
      {code === "stale_revision" ? <Notice>{t.approve.stale}</Notice> : <Problem code={code} t={t} />}
      {wrong ? (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run(() => requestCorrection(orderId, note)); }}>
          <Field label={t.approve.wrongLabel}>
            <textarea className={inputClass} rows={3} required maxLength={500} autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending}>{t.approve.sendBack}</Button>
            <Button look="quiet" onClick={() => setWrong(false)}>{t.common.cancel}</Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button look="lime" className="flex-1" disabled={pending} onClick={async () => {
            const result = await run(() => confirmOrder(orderId, revision));
            if (!result.ok && result.code === "stale_revision") router.refresh();
          }}>{fill(t.approve.approve, { total: money(total, lang) })}</Button>
          <Button look="outline" disabled={pending} onClick={() => setWrong(true)}>{t.approve.wrong}</Button>
        </div>
      )}
    </div>
  );
}

export function IssueDecision({ issueId, t }: { issueId: string; t: T<"issue"> }) {
  const { pending, code, run } = useAction();
  return (
    <div className="space-y-3">
      <Problem code={code} t={t} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => run(() => decideIssue(issueId, "proceed"))}>{t.issue.proceed}</Button>
        <Button look="outline" disabled={pending} onClick={() => run(() => decideIssue(issueId, "return"))}>{t.issue.giveBack}</Button>
      </div>
      <p className="text-sm">{t.issue.giveBackNote} {t.issue.rest}</p>
    </div>
  );
}

export function DeliveryCode({ orderId, t }: { orderId: string; t: T<"delivery"> }) {
  const { pending, code, run } = useAction();
  const [value, setValue] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <p>{t.delivery.text}</p>
      <Problem code={code} t={t} />
      {value && <output className="block text-center font-heading text-5xl font-bold tracking-[0.25em]" dir="ltr">{value}</output>}
      <Button className="w-full" disabled={pending} onClick={async () => {
        const result = await run(() => issueDeliveryCode(orderId));
        if (result.ok) setValue(result.data);
      }}>{t.delivery.show}</Button>
      {value && <p className="text-sm">{t.delivery.renew}</p>}
    </div>
  );
}

export function PayNow({ orderId, due, lang, t }: { orderId: string; due: number; lang: Locale; t: T<"pay"> }) {
  const { pending, code, run } = useAction();
  const [paymentId] = useState(() => crypto.randomUUID());
  return (
    <div className="space-y-3">
      <Problem code={code} t={t} />
      <Button className="w-full" disabled={pending} onClick={() => run(() => payInTestMode(orderId, paymentId))}>
        {pending ? t.common.working : fill(t.pay.now, { total: money(due, lang) })}
      </Button>
      <p className="text-sm text-muted">{t.pay.testNote}</p>
    </div>
  );
}

export function ComplaintForm({ orderId, t }: { orderId: string; t: T<"complaint"> }) {
  const { pending, code, run } = useAction();
  const [id, setId] = useState(() => crypto.randomUUID());
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault();
      const result = await run(() => fileComplaint(id, orderId, message));
      if (result.ok) { setSent(true); setMessage(""); setId(crypto.randomUUID()); }
    }}>
      <Field label={t.complaint.label}>
        <textarea className={inputClass} rows={3} required maxLength={2000} value={message} onChange={(e) => { setMessage(e.target.value); setSent(false); }} />
      </Field>
      <Problem code={code} t={t} />
      {sent && <Notice tone="good">{t.complaint.sent}</Notice>}
      <Button look="outline" type="submit" disabled={pending}>{t.complaint.send}</Button>
    </form>
  );
}

export function CancelOrder({ orderId, t, askReason = false }: { orderId: string; askReason?: boolean; t: T<"track" | "dash"> }) {
  const { pending, code, run } = useAction();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  if (!asking) return <Button look="danger" onClick={() => setAsking(true)}>{t.track.cancel}</Button>;
  return (
    <div className="space-y-3 rounded-3xl bg-rose p-4">
      <p className="font-bold">{t.track.cancelAsk}</p>
      {askReason && <Field label={t.dash.cancelReason} hint={t.common.optional}><input className={inputClass} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
      <Problem code={code} t={t} />
      <div className="flex flex-wrap gap-2">
        <Button look="danger" disabled={pending} onClick={() => run(() => cancelOrder(orderId, reason))}>{t.track.cancelYes}</Button>
        <Button look="quiet" onClick={() => setAsking(false)}>{t.track.keep}</Button>
      </div>
    </div>
  );
}

export function OrderAgain({ lang, serviceId, items, label, business }: { lang: Locale; business: boolean; serviceId: string; items: Record<string, number>; label: string }) {
  const router = useRouter();
  return <Button look="outline" onClick={() => { saveBasket({ serviceId, items }, business ? "business" : "personal"); router.push(`/${lang}${business ? "/business" : ""}/order`); }}>{label}</Button>;
}
