"use client";
import { useState } from "react";
import { Garment } from "@/components/garment";
import { Badge, Button, Card, Field, inputClass, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText, failure, type Result } from "@/lib/errors";
import { moneyInput, parseMoney, riyadhDate } from "@/lib/format";
import { fill, type Locale, nameOf } from "@/lib/i18n";
import { catalogueImage } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import { publishPrices, saveSetting } from "./actions";

export interface EditorItem { id: string; name_ar: string; name_en: string; image_path: string | null; active: boolean; sort_order: number }
interface EditorService { id: string; name_ar: string; name_en: string; active: boolean }
type Entry = { service_id: string; item_type_id: string; price_halalas: number };
type Texts = Pick<Dictionary, "settings" | "common" | "errors">;

const cell = (item: string, service: string) => `${item}|${service}`;

export function PriceEditor({ items, services, entries, fee, canEdit, lang, t }: {
  items: EditorItem[]; services: EditorService[]; entries: Entry[]; fee: number; canEdit: boolean; lang: Locale; t: Texts;
}) {
  const { settings, common } = t;
  const { pending, code, setCode, run } = useAction();
  const saved = new Map(entries.map((e) => [cell(e.item_type_id, e.service_id), moneyInput(e.price_halalas)]));
  // Only what was typed is kept here, so fresh data from the server always shows through.
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [feeDraft, setFeeDraft] = useState<string | null>(null);
  const [later, setLater] = useState(false);
  const [date, setDate] = useState(() => riyadhDate(1));
  const [listId, setListId] = useState(() => crypto.randomUUID());
  const [done, setDone] = useState<string | null>(null);
  const changed = feeDraft !== null || Object.keys(draft).length > 0;
  const shown = services.filter((s) => s.active);

  const edit = (key: string, value: string) => { setDone(null); setCode(null); setDraft({ ...draft, [key]: value }); };
  const discard = () => { setDraft({}); setFeeDraft(null); setCode(null); };

  async function publish() {
    const result = await run(async (): Promise<Result<unknown>> => {
      const values = new Map([...saved, ...Object.entries(draft)]);
      const list: Entry[] = [];
      for (const [key, text] of values) {
        if (!text.trim()) continue;
        const price = parseMoney(text);
        if (!price) return failure("bad_price");
        const [item_type_id, service_id] = key.split("|");
        list.push({ item_type_id, service_id, price_halalas: price });
      }
      const newFee = feeDraft === null ? fee : parseMoney(feeDraft);
      if (newFee === null) return failure("bad_price");
      return publishPrices({ id: listId, fee: newFee, startDate: later ? date : null, entries: list });
    });
    if (result.ok) {
      setDone(later ? settings.scheduled : settings.published);
      discard();
      setListId(crypto.randomUUID());
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-2xl text-muted">{canEdit ? settings.text : settings.viewOnly}</p>
        <Field label={settings.fee} className="w-36">
          <input className={`${inputClass} text-center font-bold`} dir="ltr" inputMode="decimal" disabled={!canEdit}
            value={feeDraft ?? moneyInput(fee)} onChange={(e) => { setDone(null); setFeeDraft(e.target.value); }} />
        </Field>
      </div>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {items.filter((item) => canEdit || item.active).map((item) => (
          <li key={item.id} className="space-y-3 rounded-3xl bg-white p-4">
            <ItemHead item={item} canEdit={canEdit} lang={lang} t={t} />
            <div className="grid grid-cols-3 items-end gap-2">
              {shown.map((service) => {
                const key = cell(item.id, service.id);
                const label = nameOf(service, lang);
                return (
                  <label key={service.id} className="space-y-1 text-sm text-muted">
                    <span className="block">{label}</span>
                    <input className={`${inputClass} px-2 text-center font-bold`} dir="ltr" inputMode="decimal" autoComplete="off" disabled={!canEdit}
                      aria-label={`${nameOf(item, lang)}, ${label}`} aria-invalid={Boolean(draft[key]?.trim()) && !parseMoney(draft[key])}
                      value={draft[key] ?? saved.get(key) ?? ""} onChange={(e) => edit(key, e.target.value)} />
                  </label>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      {canEdit && (
        <Card className="sticky bottom-2 space-y-3 shadow-lg">
          {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
          {done && <Notice tone="good">{done}</Notice>}
          <div className="flex flex-wrap items-end gap-3">
            <Field label={settings.when} className="w-52">
              <select className={inputClass} value={later ? "later" : "now"} onChange={(e) => setLater(e.target.value === "later")}>
                <option value="now">{settings.now}</option>
                <option value="later">{settings.later}</option>
              </select>
            </Field>
            {later && <Field label={settings.date}><input type="date" className={inputClass} min={riyadhDate(1)} value={date} onChange={(e) => setDate(e.target.value)} /></Field>}
            <Button disabled={pending || !changed} onClick={publish}>{pending ? common.working : settings.publish}</Button>
            <Button look="quiet" disabled={pending || !changed} onClick={discard}>{settings.discard}</Button>
          </div>
          <p className="text-sm text-muted">{changed ? settings.publishAsk : settings.noChange}</p>
        </Card>
      )}
    </div>
  );
}

function ItemHead({ item, canEdit, lang, t }: { item: EditorItem; canEdit: boolean; lang: Locale; t: Texts }) {
  const { settings, common } = t;
  const { pending, code, run } = useAction();
  const [editing, setEditing] = useState(false);
  const name = nameOf(item, lang);
  const save = (values: Record<string, unknown>) => run(() => saveSetting("item_types", "change", { id: item.id, ...values }));

  const upload = (file: File) => run(async (): Promise<Result<unknown>> => {
    const image = await catalogueImage(file);
    if (!image) return failure("bad_image");
    const path = `${item.id}/${crypto.randomUUID()}.webp`;
    const { error } = await createClient().storage.from("catalogue").upload(path, image, { contentType: "image/webp", cacheControl: "31536000" });
    if (error) return failure("upload_failed");
    return saveSetting("item_types", "change", { id: item.id, image_path: path });
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Garment item={item} className="w-16 flex-none" />
        <h2 className="flex-1 text-lg">{name} {!item.active && <Badge>{settings.hidden}</Badge>}</h2>
        {canEdit && <Button look="quiet" className="px-4" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? common.close : common.edit}</Button>}
      </div>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      {editing && (
        <form className="space-y-3 rounded-2xl bg-page p-3" onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const result = await save({ name_ar: form.get("ar"), name_en: form.get("en"), sort_order: Number(form.get("order")) });
          if (result.ok) setEditing(false);
        }}>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex min-h-12 cursor-pointer items-center rounded-full border-2 border-blue bg-white px-5 font-bold text-blue has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue">
              {pending ? common.working : settings.image}
              <input type="file" accept="image/png,image/jpeg,image/webp" disabled={pending} aria-label={fill(settings.imageOf, { name })} className="sr-only"
                onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
            </label>
            {item.image_path && <Button look="quiet" disabled={pending} onClick={() => save({ image_path: null })}>{settings.undoImage}</Button>}
            <Button look="quiet" disabled={pending} onClick={() => save({ active: !item.active })}>{item.active ? settings.hide : settings.show}</Button>
          </div>
          <Field label={settings.nameAr}><input name="ar" dir="rtl" required maxLength={80} defaultValue={item.name_ar} className={inputClass} /></Field>
          <Field label={settings.nameEn}><input name="en" dir="ltr" required maxLength={80} defaultValue={item.name_en} className={inputClass} /></Field>
          <Field label={settings.order}><input name="order" type="number" min={0} max={9999} required defaultValue={item.sort_order} className={inputClass} /></Field>
          <Button type="submit" disabled={pending}>{common.save}</Button>
        </form>
      )}
    </div>
  );
}
