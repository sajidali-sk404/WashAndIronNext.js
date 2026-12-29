"use client";
import { useState } from "react";
import { Button, Field, inputClass, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { latinDigits } from "@/lib/format";
import { fill, type Locale, nameOf } from "@/lib/i18n";
import { areasOf, type Zone } from "../account/address-form";
import type { Point } from "../map/config";
import { MapPicker } from "../map/map-picker";
import { saveSetting } from "./actions";

/** A served area is a circle: its middle on the map, and how far it reaches. */
export function ZoneArea({ lang, zone, t }: {
  lang: Locale; zone: Zone; t: Pick<Dictionary, "places" | "common" | "errors" | "map">;
}) {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState<Point | null>(zone.latitude !== null && zone.longitude !== null ? { latitude: zone.latitude, longitude: zone.longitude } : null);
  const [km, setKm] = useState(String((zone.radius_m ?? 5000) / 1000));
  const { pending, code, run, setCode } = useAction();
  const { places, common } = t;
  if (!open) {
    return (
      <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
        <span className="text-muted">{zone.radius_m ? fill(places.reach, { km: zone.radius_m / 1000 }) : places.noArea}</span>
        <Button look="quiet" aria-label={`${places.setArea}: ${nameOf(zone, lang)}`} onClick={() => setOpen(true)}>{places.setArea}</Button>
      </div>
    );
  }
  return (
    <form className="w-full space-y-4 border-t border-line pt-3" onSubmit={async (e) => {
      e.preventDefault();
      const radius = Math.round(Number(latinDigits(km).replace("٫", ".")) * 1000);
      if (!pin || !(radius >= 100 && radius <= 100_000)) return setCode("bad_area");
      if ((await run(() => saveSetting("zones", "change", { id: zone.id, ...pin, radius_m: radius }))).ok) setOpen(false);
    }}>
      <MapPicker lang={lang} areas={areasOf([zone])} value={pin} onChange={setPin} t={t} />
      <Field label={places.radius}><input className={inputClass} dir="ltr" inputMode="decimal" maxLength={5} value={km} onChange={(e) => setKm(e.target.value)} /></Field>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{common.save}</Button>
        <Button look="quiet" onClick={() => setOpen(false)}>{common.cancel}</Button>
      </div>
    </form>
  );
}
