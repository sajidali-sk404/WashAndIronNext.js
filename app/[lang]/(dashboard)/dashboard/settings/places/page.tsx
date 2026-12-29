import type { Metadata } from "next";
import { Badge, Card, Field, inputClass } from "@/components/ui";
import { getPlaces } from "@/features/settings/queries";
import { AddRow, ToggleRow } from "@/features/settings/rows";
import { ZoneArea } from "@/features/settings/zone-area";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { clock, weekdayName } from "@/lib/format";
import { nameOf } from "@/lib/i18n";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/settings/places">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.places.title };
}

export default async function PlacesPage({ params }: PageProps<"/[lang]/dashboard/settings/places">) {
  const { lang, t } = await pageContext(params);
  await requireRole(lang, "/dashboard/settings/places", ...access.places);
  const { branches, zones, slots } = await getPlaces();
  const { places, common, errors, settings } = t;
  const texts = { places, common, errors };
  const nameFields = (
    <>
      <Field label={settings.nameAr}><input name="name_ar" dir="rtl" required maxLength={80} className={inputClass} /></Field>
      <Field label={settings.nameEn}><input name="name_en" dir="ltr" required maxLength={80} className={inputClass} /></Field>
    </>
  );
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">{places.title}</h1>
      {branches.map((branch) => (
        <Card key={branch.id} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl">{nameOf(branch, lang)}</h2>
            <ToggleRow table="branches" id={branch.id} active={branch.active} name={nameOf(branch, lang)} t={texts} />
          </div>
          <section className="space-y-3">
            <h3 className="text-xl">{places.zones}</h3>
            <ul className="space-y-2">
              {zones.filter((z) => z.branch_id === branch.id).map((zone) => (
                <li key={zone.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-page px-4 py-2">
                  <strong>{nameOf(zone, lang)}</strong>
                  <ToggleRow table="zones" id={zone.id} active={zone.active} name={nameOf(zone, lang)} t={texts} />
                  <ZoneArea lang={lang} zone={zone} t={{ places, common, errors, map: t.map }} />
                </li>
              ))}
            </ul>
            <AddRow table="zones" label={places.newZone} extra={{ branch_id: branch.id }} t={texts}>{nameFields}</AddRow>
          </section>
          <details className="space-y-3">
            <summary className="min-h-11 py-2 font-heading text-xl font-bold">{places.slots} <Badge>{slots.filter((s) => s.branch_id === branch.id && s.active).length}</Badge></summary>
            <ul className="grid gap-2 lg:grid-cols-2">
              {slots.filter((s) => s.branch_id === branch.id).map((slot) => {
                const label = `${weekdayName(slot.weekday, lang)} ${clock(slot.starts_at, lang)} – ${clock(slot.ends_at, lang)}`;
                return (
                  <li key={slot.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-page px-4 py-2">
                    <span><strong>{label}</strong><span className="block text-sm text-muted">{places.capacity}: {slot.capacity}</span></span>
                    <ToggleRow table="time_slots" id={slot.id} active={slot.active} name={label} t={texts} />
                  </li>
                );
              })}
            </ul>
            <AddRow table="time_slots" label={places.newSlot} extra={{ branch_id: branch.id }} t={texts}>
              <Field label={places.weekday}>
                <select name="num:weekday" className={inputClass}>{[0, 1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{weekdayName(d, lang)}</option>)}</select>
              </Field>
              <Field label={places.from}><input name="starts_at" type="time" required className={inputClass} /></Field>
              <Field label={places.to}><input name="ends_at" type="time" required className={inputClass} /></Field>
              <Field label={places.capacity}><input name="num:capacity" type="number" min={1} max={1000} defaultValue={20} required className={inputClass} /></Field>
            </AddRow>
          </details>
        </Card>
      ))}
      <Card className="space-y-3">
        <h2 className="text-xl">{places.newBranch}</h2>
        <AddRow table="branches" label={common.add} t={texts}>{nameFields}</AddRow>
      </Card>
    </div>
  );
}
