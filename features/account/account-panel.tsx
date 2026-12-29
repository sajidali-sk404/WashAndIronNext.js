"use client";
import { useState } from "react";
import { Button, Card, Empty, Field, inputClass, Ltr, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { showPhone } from "@/lib/format";
import { type Locale, nameOf } from "@/lib/i18n";
import { deleteAccount, removeAddress, saveName, signOut } from "./actions";
import { AddressForm, type Zone } from "./address-form";
import type { Address } from "./queries";

export function AccountPanel({ lang, profile, addresses, zones, isStaff, email, t }: {
  lang: Locale; profile: { full_name: string | null; phone: string | null }; addresses: Address[]; zones: Zone[]; isStaff: boolean;
  /** Set for accounts that use Google. */ email: string | null;
  t: { account: Dictionary["account"]; auth: Dictionary["auth"]; common: Dictionary["common"]; errors: Dictionary["errors"]; nav: Dictionary["nav"]; map: Dictionary["map"] };
}) {
  const { pending, code, run } = useAction();
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState(profile.full_name ?? "");
  const [saved, setSaved] = useState(false);
  const leave = async (action: typeof signOut) => {
    const result = await run(action);
    // A full page load drops everything the signed-in page kept in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (result.ok) window.location.assign(`/${lang}`);
  };

  return (
    <div className="space-y-4">
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      <Card className="space-y-4">
        <h2 className="text-xl">{t.account.details}</h2>
        <p><span className="text-muted">{t.auth.phone}: </span><Ltr>{showPhone(profile.phone)}</Ltr></p>
        {email && <p><span className="text-muted">{t.auth.googleAccount}: </span><Ltr>{email}</Ltr></p>}
        <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => {
          e.preventDefault();
          setSaved((await run(() => saveName(name))).ok);
        }}>
          <Field label={t.auth.name} className="min-w-56 flex-1">
            <input className={inputClass} value={name} maxLength={120} autoComplete="name" onChange={(e) => { setName(e.target.value); setSaved(false); }} />
          </Field>
          <Button type="submit" disabled={pending || name.trim() === (profile.full_name ?? "")}>{t.common.save}</Button>
        </form>
        {saved && <Notice tone="good">{t.common.saved}</Notice>}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-xl">{t.account.addresses}</h2>
        {addresses.length === 0 && !adding && <Empty>{t.account.noAddresses}</Empty>}
        <ul className="space-y-2">
          {addresses.map((address) => (
            <li key={address.id} className="flex items-center gap-3 rounded-2xl bg-page p-4">
              <div className="flex-1">
                <strong>{address.label ?? nameOf(address.zones, lang)}</strong>
                <p className="text-muted">{[address.district, address.street, address.building].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</p>
              </div>
              <Button look="quiet" disabled={pending} onClick={() => run(() => removeAddress(address.id))}>{t.common.remove}</Button>
            </li>
          ))}
        </ul>
        {adding
          ? <AddressForm lang={lang} zones={zones} t={t} onSaved={() => setAdding(false)} onCancel={() => setAdding(false)} />
          : <Button look="outline" onClick={() => setAdding(true)}>{t.common.add}</Button>}
      </Card>

      <Button look="outline" className="w-full" disabled={pending} onClick={() => leave(signOut)}>{t.nav.signOut}</Button>

      {!isStaff && (
        <Card className="space-y-3">
          <h2 className="text-xl">{t.account.deleteTitle}</h2>
          <p className="text-muted">{t.account.deleteText}</p>
          {deleting ? (
            <div className="flex flex-wrap gap-2">
              <Button look="danger" disabled={pending} onClick={() => leave(deleteAccount)}>{t.account.deleteYes}</Button>
              <Button look="quiet" onClick={() => setDeleting(false)}>{t.common.cancel}</Button>
            </div>
          ) : <Button look="danger" onClick={() => setDeleting(true)}>{t.account.deleteTitle}</Button>}
        </Card>
      )}
    </div>
  );
}
