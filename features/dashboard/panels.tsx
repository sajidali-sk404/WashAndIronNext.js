"use client";
import { useState } from "react";
import { Button, Field, inputClass, type Look, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { fill } from "@/lib/i18n";
import { assignRider, closeComplaint, recordCash, recordCashRefund, requestInvoice, sendOut } from "./actions";
import type { Rider } from "./queries";

type Errors = Dictionary["errors"];

export function AssignRider({ orderId, kind, riders, current, t }: {
  orderId: string; kind: "pickup" | "delivery"; riders: Rider[]; current: string | null;
  t: { dispatch: Dictionary["dispatch"]; errors: Errors };
}) {
  const { pending, code, run } = useAction();
  const [rider, setRider] = useState(current ?? "");
  if (!riders.length) return <p className="text-sm text-muted">{t.dispatch.noRiders}</p>;
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (rider) void run(() => assignRider(orderId, rider, kind)); }}>
      <div className="flex gap-2">
        <select aria-label={t.dispatch.choose} required value={rider} onChange={(e) => setRider(e.target.value)} className={`${inputClass} flex-1`}>
          <option value="">{t.dispatch.choose}</option>
          {riders.map((r) => <option key={r.id} value={r.id}>{r.name} ({fill(t.dispatch.jobs, { count: r.jobs })})</option>)}
        </select>
        <Button type="submit" disabled={pending || !rider || rider === current}>{t.dispatch.assign}</Button>
      </div>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
    </form>
  );
}

/** One-click staff actions. The server decides whether each is allowed. */
export function StaffAction({ kind, id, label, look = "outline", errors }: {
  kind: "sendOut" | "cash" | "refund" | "invoice"; id: string; label: string; look?: Look; errors: Errors;
}) {
  const { pending, code, run } = useAction();
  const [paymentId] = useState(() => crypto.randomUUID());
  const actions = {
    sendOut: () => sendOut(id), cash: () => recordCash(paymentId, id),
    refund: () => recordCashRefund(id), invoice: () => requestInvoice(id),
  };
  return (
    <div className="space-y-2">
      <Button look={look} disabled={pending} onClick={() => run<unknown>(actions[kind])}>{label}</Button>
      {code && <Notice tone="error">{errorText(code, errors)}</Notice>}
    </div>
  );
}

export function AnswerComplaint({ id, t }: { id: string; t: { complaint: Dictionary["complaint"]; dash: Dictionary["dash"]; errors: Errors } }) {
  const { pending, code, run } = useAction();
  const [text, setText] = useState("");
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void run(() => closeComplaint(id, text)); }}>
      <Field label={t.complaint.answer}><textarea required rows={2} maxLength={2000} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      <Button type="submit" disabled={pending}>{t.dash.answer}</Button>
    </form>
  );
}
