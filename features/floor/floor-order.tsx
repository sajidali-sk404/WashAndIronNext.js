"use client";
import { useState } from "react";
import { Garment } from "@/components/garment";
import { Badge, Button, Card, Field, inputClass, Ltr, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText, type Result } from "@/lib/errors";
import { fill, type Locale, nameOf } from "@/lib/i18n";
import { conditionCodes, type IssueKind, issueKinds } from "@/lib/orders";
import type { CatalogueItem } from "../catalogue/queries";
import { type FloorStep, itemFound, moveOrder, registerIssuePhoto, registerPhoto, removeItem, reportIssue, saveItem } from "./actions";
import type { FloorOrder } from "./queries";
import { uploadPhoto } from "./upload";

type Texts = Pick<Dictionary, "floor" | "common" | "errors" | "conditions" | "kinds" | "issue" | "track">;
type Item = FloorOrder["items"][number];

/** A button that opens the tablet camera (or a file picker on a computer). */
function PhotoButton({ label, disabled, onPhoto, look = "primary" }: { label: string; disabled?: boolean; onPhoto: (file: File) => void; look?: "primary" | "outline" }) {
  return (
    <label className={`inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full px-6 py-2.5 font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue has-disabled:cursor-not-allowed has-disabled:opacity-45 ${look === "primary" ? "bg-blue text-white" : "border-2 border-blue bg-white text-blue"}`}>
      {label}
      <input type="file" accept="image/*" capture="environment" disabled={disabled} className="sr-only" onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) onPhoto(file);
      }} />
    </label>
  );
}

export function FloorOrderView({ order, types, canPhotograph, lang, t }: {
  order: FloorOrder; types: CatalogueItem[]; canPhotograph: boolean; lang: Locale; t: Texts;
}) {
  const { pending, code, run } = useAction();
  const { floor } = t;
  const laundryRoute = order.capture_route === "laundry";
  const listing = laundryRoute && order.status === "itemizing";
  const working = ["confirmed", "received", "processing", "ready"].includes(order.status);
  const held = order.items.some((i) => i.issues.some((s) => !s.decision));
  const unready = order.items.some((i) => !i.count_only && !i.photos.length);

  const next: { step: FloorStep; label: string; blocked?: boolean } | null =
    (order.status === "confirmed" && !laundryRoute) || (order.status === "rider_assigned" && laundryRoute) ? { step: "receive", label: floor.receive }
    : order.status === "received" && laundryRoute ? { step: "list", label: floor.list }
    : listing ? { step: "submit", label: floor.submit, blocked: !order.items.length || unready }
    : order.status === "received" || order.status === "confirmed" ? { step: "clean", label: floor.clean }
    : order.status === "processing" ? { step: "ready", label: floor.ready, blocked: held }
    : null;

  return (
    <div className="space-y-5">
      {order.correction && <Notice>{floor.correction}: {order.correction}</Notice>}
      {order.bags.length > 0 && (
        <p>{floor.bags}: {order.bags.map((bag) => <span key={bag.id} className="mx-1"><Badge tone="blue"><Ltr>{bag.seal_code}</Ltr></Badge></span>)}</p>
      )}
      {listing && <AddItem order={order} types={types} canPhotograph={canPhotograph} lang={lang} t={t} />}
      {order.status === "awaiting_confirmation" && (
        <div className="space-y-3">
          <Notice tone="good">{floor.sent}</Notice>
          {laundryRoute && <Button look="outline" disabled={pending} onClick={() => run(() => moveOrder(order.order_id, "takeBack"))}>{floor.takeBack}</Button>}
        </div>
      )}
      {!laundryRoute && ["booked", "rider_assigned", "itemizing"].includes(order.status) && <Notice>{floor.waitingRider}</Notice>}

      {order.items.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl">{fill(t.common.items, { count: order.items.filter((i) => !i.returned_at).length })}</h2>
          {working && <p className="text-muted">{floor.compare}</p>}
          <ul className="grid gap-3 md:grid-cols-2">
            {order.items.map((item) => (
              <FloorItem key={item.id} item={item} order={order} listing={listing} working={working} canPhotograph={canPhotograph} lang={lang} t={t} />
            ))}
          </ul>
        </section>
      )}

      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      {next && (
        <div className="sticky bottom-0 -mx-4 bg-page p-4">
          <Button look="lime" className="min-h-16 w-full text-lg" disabled={pending || next.blocked} onClick={() => run(() => moveOrder(order.order_id, next.step))}>
            {pending ? t.common.working : next.label}
          </Button>
          {next.blocked && held && <p className="mt-2 text-center font-bold text-error">{t.errors.item_on_hold}</p>}
          {next.blocked && listing && unready && <p className="mt-2 text-center font-bold text-error">{t.errors.photo_missing}</p>}
        </div>
      )}
    </div>
  );
}

function AddItem({ order, types, canPhotograph, lang, t }: { order: FloorOrder; types: CatalogueItem[]; canPhotograph: boolean; lang: Locale; t: Texts }) {
  const { pending, code, run } = useAction();
  const { floor } = t;
  const [typeId, setTypeId] = useState(types[0]?.id ?? "");
  const [conditions, setConditions] = useState<(typeof conditionCodes)[number][]>([]);
  const [note, setNote] = useState("");
  const [bagId, setBagId] = useState(order.bags[0]?.id ?? null);

  const add = (file: File | null) => run(async (): Promise<Result<unknown>> => {
    const id = crypto.randomUUID();
    const saved = await saveItem({ id, orderId: order.order_id, typeId, bagId, conditions, note, countOnly: !file });
    if (!saved.ok) return saved;
    setConditions([]);
    setNote("");
    // From here the item exists. If its photo fails, the item shows a "take photo" button.
    if (!file) return saved;
    const photoId = crypto.randomUUID();
    const uploaded = await uploadPhoto("item-photos", `${order.order_id}/${id}`, photoId, file);
    return uploaded.ok ? registerPhoto(photoId, id) : uploaded;
  });

  return (
    <Card className="space-y-4">
      <h2 className="text-xl">{floor.addItem}</h2>
      <div role="group" aria-label={floor.type} className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
        {types.map((type) => (
          <button key={type.id} type="button" aria-pressed={type.id === typeId} onClick={() => setTypeId(type.id)}
            className="space-y-1 rounded-2xl border-2 border-line p-2 font-bold aria-pressed:border-blue aria-pressed:bg-sky">
            <Garment item={type} className="mx-auto w-14" />{nameOf(type, lang)}
          </button>
        ))}
      </div>
      <div role="group" aria-label={floor.condition} className="flex flex-wrap gap-2">
        <Toggle on={!conditions.length} onClick={() => setConditions([])}>{t.track.good}</Toggle>
        {conditionCodes.map((c) => (
          <Toggle key={c} on={conditions.includes(c)} onClick={() => setConditions(conditions.includes(c) ? conditions.filter((x) => x !== c) : [...conditions, c])}>{t.conditions[c]}</Toggle>
        ))}
      </div>
      {order.bags.length > 1 && (
        <div role="group" aria-label={floor.bags} className="flex flex-wrap gap-2">
          {order.bags.map((bag) => <Toggle key={bag.id} on={bag.id === bagId} onClick={() => setBagId(bag.id)}><Ltr>{bag.seal_code}</Ltr></Toggle>)}
        </div>
      )}
      <Field label={floor.note} hint={t.common.optional}><input className={inputClass} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        {canPhotograph && <PhotoButton label={pending ? t.common.working : floor.addPhoto} disabled={pending || !typeId} onPhoto={add} />}
        <Button look="quiet" disabled={pending || !typeId} onClick={() => add(null)}>{floor.addCount}</Button>
        <span className="text-sm text-muted">{floor.countHint}</span>
      </div>
    </Card>
  );
}

const Toggle = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick}
    className="min-h-12 rounded-full border-2 border-line px-5 font-bold aria-pressed:border-blue aria-pressed:bg-sky">{children}</button>
);

function FloorItem({ item, order, listing, working, canPhotograph, lang, t }: {
  item: Item; order: FloorOrder; listing: boolean; working: boolean; canPhotograph: boolean; lang: Locale; t: Texts;
}) {
  const { pending, code, run } = useAction();
  const { floor } = t;
  const [reporting, setReporting] = useState(false);
  const name = nameOf(item.type, lang);
  const open = item.issues.find((i) => !i.decision);

  const retake = (file: File) => run(async (): Promise<Result<unknown>> => {
    const photoId = crypto.randomUUID();
    const uploaded = await uploadPhoto("item-photos", `${order.order_id}/${item.id}`, photoId, file);
    return uploaded.ok ? registerPhoto(photoId, item.id) : uploaded;
  });

  return (
    <li className={`space-y-3 rounded-3xl p-4 ${open ? "bg-rose" : "bg-white"} ${item.returned_at ? "opacity-70" : ""}`}>
      <div className="flex gap-4">
        {item.photos.length > 0 ? item.photos.slice(0, 1).map((url) => (
          <a key={url} href={url} target="_blank" rel="noreferrer" className="w-32 flex-none">
            <img src={url} alt={fill(t.common.photo, { name })} className="aspect-square w-full rounded-2xl bg-line object-cover" />
          </a>
        )) : <Garment item={item.type ? { ...item.type, image_path: null } : null} className="w-32 flex-none opacity-40" />}
        <div className="flex-1 space-y-2">
          <strong className="block text-lg">{name}</strong>
          <div className="flex flex-wrap gap-1.5">
            {!item.conditions.length && !item.condition_note && <Badge>{t.track.good}</Badge>}
            {item.conditions.map((c) => <Badge key={c} tone="error">{t.conditions[c as keyof Texts["conditions"]] ?? c}</Badge>)}
            {item.count_only ? <Badge tone="blue">{t.track.countOnly}</Badge> : !item.photos.length && <Badge tone="error">{floor.noPhotoYet}</Badge>}
            {open && <Badge tone="error">{t.issue.onHold}</Badge>}
          </div>
          {item.condition_note && <p className="text-muted">{item.condition_note}</p>}
          {item.returned_at && <p className="font-bold">{floor.returned}</p>}
        </div>
      </div>
      {item.issues.map((issue) => (
        <div key={issue.id} className="space-y-2 rounded-2xl bg-page p-3">
          <p><strong>{t.kinds[issue.kind]}</strong>{issue.note && `: ${issue.note}`}</p>
          {issue.photos.map((url) => <img key={url} src={url} alt={fill(t.common.photo, { name: t.kinds[issue.kind] })} className="size-28 rounded-2xl object-cover" />)}
          {issue.decision ? <p className="text-muted">{t.issue[`decided_${issue.decision}`]}</p>
            : issue.kind === "missing" && <Button look="outline" disabled={pending} onClick={() => run(() => itemFound(issue.id))}>{floor.found}</Button>}
        </div>
      ))}
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      {listing && (
        <div className="flex flex-wrap gap-2">
          {canPhotograph && !item.count_only && <PhotoButton look="outline" label={item.photos.length ? floor.retake : floor.takePhoto} disabled={pending} onPhoto={retake} />}
          <Button look="danger" disabled={pending} onClick={() => run(() => removeItem(item.id))}>{t.common.remove}</Button>
        </div>
      )}
      {working && !open && !item.returned_at && (reporting
        ? <ReportIssue order={order} itemId={item.id} t={t} onClose={() => setReporting(false)} />
        : <Button look="quiet" onClick={() => setReporting(true)}>{floor.report}</Button>)}
    </li>
  );
}

function ReportIssue({ order, itemId, t, onClose }: { order: FloorOrder; itemId: string; t: Texts; onClose: () => void }) {
  const { pending, code, run } = useAction();
  const { floor } = t;
  const [ids] = useState(() => ({ issue: crypto.randomUUID(), photo: crypto.randomUUID() }));
  const [kind, setKind] = useState<IssueKind>("stain");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const send = () => run(async (): Promise<Result<unknown>> => {
    const reported = await reportIssue(ids.issue, itemId, kind, note);
    if (!reported.ok || !file) return reported;
    const uploaded = await uploadPhoto("issue-photos", `${order.order_id}/${ids.issue}`, ids.photo, file);
    return uploaded.ok ? registerIssuePhoto(ids.photo, ids.issue) : uploaded;
  });

  return (
    <form className="space-y-3 rounded-2xl bg-page p-4" onSubmit={async (e) => { e.preventDefault(); if ((await send()).ok) onClose(); }}>
      <div role="group" aria-label={floor.problem} className="flex flex-wrap gap-2">
        {issueKinds.map((k) => <Toggle key={k} on={k === kind} onClick={() => setKind(k)}>{t.kinds[k]}</Toggle>)}
      </div>
      <Field label={floor.note} hint={t.common.optional}><input className={inputClass} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <div className="flex flex-wrap items-center gap-2">
        <PhotoButton look="outline" label={floor.problemPhoto} disabled={pending} onPhoto={setFile} />
        {file && <Badge tone="lime">✓</Badge>}
      </div>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{pending ? t.common.working : floor.sendProblem}</Button>
        <Button look="quiet" disabled={pending} onClick={onClose}>{t.common.cancel}</Button>
      </div>
    </form>
  );
}
