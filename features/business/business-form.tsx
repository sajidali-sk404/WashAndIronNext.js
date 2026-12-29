"use client";
import { useState } from "react";
import { Button, Field, inputClass, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { saveBusiness } from "./actions";
import type { Business } from "./queries";

export function BusinessForm({ business, onSaved, t }: {
  business: Business | null; onSaved?: (id: string) => void;
  t: { business: Dictionary["business"]; common: Dictionary["common"]; errors: Dictionary["errors"] };
}) {
  const [name, setName] = useState(business?.name ?? "");
  const [cr, setCr] = useState(business?.cr_number ?? "");
  const [vat, setVat] = useState(business?.vat_number ?? "");
  const [saved, setSaved] = useState(false);
  const { pending, code, run } = useAction();
  const field = (set: (value: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { set(e.target.value); setSaved(false); };
  return (
    <form noValidate className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      const result = await run(() => saveBusiness({ name, cr_number: cr, vat_number: vat }));
      if (result.ok) { setSaved(true); onSaved?.(result.data.id); }
    }}>
      <Field label={t.business.name}>
        <input className={inputClass} autoComplete="organization" maxLength={160} value={name} onChange={field(setName)} aria-invalid={code === "bad_business_name"} />
      </Field>
      <Field label={t.business.cr}>
        <input className={inputClass} dir="ltr" inputMode="numeric" maxLength={14} value={cr} onChange={field(setCr)} aria-invalid={code === "bad_cr"} />
      </Field>
      <Field label={t.business.vat} hint={t.common.optional}>
        <input className={inputClass} dir="ltr" inputMode="numeric" maxLength={20} value={vat} onChange={field(setVat)} aria-invalid={code === "bad_vat"} />
      </Field>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      {saved && <Notice tone="good">{t.common.saved}</Notice>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? t.common.working : t.business.save}</Button>
    </form>
  );
}
