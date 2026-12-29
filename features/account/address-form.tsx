"use client";
import { useState } from "react";
import { Button, Field, inputClass, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { type Locale, nameOf } from "@/lib/i18n";
import { describePin } from "../map/actions";
import type { Area, Point } from "../map/config";
import { MapPicker } from "../map/map-picker";
import { addAddress } from "./actions";

export type Zone = { id: string; name_ar: string; name_en: string; latitude: number | null; longitude: number | null; radius_m: number | null };

export const areasOf = (zones: Zone[]): Area[] => zones.flatMap((z) =>
  z.latitude !== null && z.longitude !== null && z.radius_m !== null ? [{ latitude: z.latitude, longitude: z.longitude, radius: z.radius_m }] : []);

/** First the pin on the map, then the details a rider needs at the door. */
export function AddressForm({ lang, zones, t, onSaved, onCancel }: {
  lang: Locale; zones: Zone[]; onSaved: (id: string) => void; onCancel?: () => void;
  t: { account: Dictionary["account"]; common: Dictionary["common"]; errors: Dictionary["errors"]; map: Dictionary["map"] };
}) {
  const [id] = useState(() => crypto.randomUUID());
  const [pin, setPin] = useState<Point | null>(null);
  const [place, setPlace] = useState<{ zoneId: string | null; district: string; street: string } | null>(null);
  const { pending, code, run, setCode } = useAction();
  const { account, common, map } = t;
  // Areas the owner has not drawn on the map are chosen by name.
  const unmapped = zones.filter((z) => z.radius_m === null);

  async function confirmPin() {
    if (!pin) return;
    const result = await run(() => describePin(pin, lang));
    if (!result.ok) return;
    if (!result.data.zoneId && !unmapped.length) setCode("outside_area");
    else setPlace(result.data);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pin || !place) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "");
    const result = await run(() => addAddress({
      id, zone_id: place.zoneId ?? value("zone"), label: value("label"), district: value("district"),
      street: value("street"), building: value("building"), notes: value("notes"), ...pin,
    }));
    if (result.ok) onSaved(result.data.id);
  }

  const problem = code && <Notice tone="error">{errorText(code, t.errors)}</Notice>;
  const cancel = onCancel && <Button look="quiet" onClick={onCancel}>{common.cancel}</Button>;

  if (!place) {
    return (
      <div className="space-y-4 rounded-3xl bg-page p-4">
        <h3 className="text-lg">{map.title}</h3>
        <MapPicker lang={lang} areas={areasOf(zones)} value={pin} onChange={(point) => { setPin(point); setCode(null); }} t={t} />
        {problem}
        <div className="flex flex-wrap gap-2">
          <Button className="flex-1" disabled={!pin || pending} onClick={confirmPin}>{pending ? common.working : map.confirm}</Button>
          {cancel}
        </div>
      </div>
    );
  }

  const zone = zones.find((z) => z.id === place.zoneId);
  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl bg-page p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-lime px-4 py-2">
        <strong>{map.pinned}{zone && `: ${nameOf(zone, lang)}`}</strong>
        <Button look="quiet" onClick={() => { setPlace(null); setCode(null); }}>{map.move}</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {!zone && (
          <Field label={account.zone}>
            <select name="zone" required className={inputClass}>
              {unmapped.map((z) => <option key={z.id} value={z.id}>{nameOf(z, lang)}</option>)}
            </select>
          </Field>
        )}
        <Field label={account.district}><input name="district" required maxLength={120} defaultValue={place.district} autoComplete="address-level3" className={inputClass} /></Field>
        <Field label={account.street}><input name="street" required maxLength={200} defaultValue={place.street} autoComplete="address-line1" className={inputClass} /></Field>
        <Field label={account.building} hint={common.optional}><input name="building" maxLength={60} autoComplete="address-line2" className={inputClass} /></Field>
        <Field label={account.label} hint={common.optional}><input name="label" maxLength={60} placeholder={account.labelHint} className={inputClass} /></Field>
        <Field label={account.addressNotes} hint={common.optional}><input name="notes" maxLength={500} className={inputClass} /></Field>
      </div>
      {problem}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{common.save}</Button>
        {cancel}
      </div>
    </form>
  );
}
