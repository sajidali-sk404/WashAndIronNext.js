"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Garment } from "@/components/garment";
import { Button, Card, Field, inputClass, Notice, Row } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { clock, day, latinDigits, money } from "@/lib/format";
import { fill, type Locale, nameOf } from "@/lib/i18n";
import { AddressForm, type Zone } from "../account/address-form";
import type { Address } from "../account/queries";
import { SignIn } from "../auth/sign-in";
import { estimate } from "../basket/estimate";
import { type Basket, type BasketKind, clearBasket, maxQuantity, saveBasket, useBasket } from "../basket/store";
import { BusinessForm } from "../business/business-form";
import type { Catalogue } from "../catalogue/queries";
import { bookOrder, findSlots, type Slot } from "./actions";

type Step = "basket" | "signin" | "company" | "details" | "review";
type Texts = Pick<Dictionary, "order" | "auth" | "account" | "common" | "errors" | "home" | "map" | "business">;

export function OrderFlow({ lang, catalogue, addresses, zones, missing, signedIn, onlinePayment, google, kind = "personal", organizationId = null, resume = false, t }: {
  lang: Locale; catalogue: Catalogue; addresses: Address[]; zones: Zone[]; onlinePayment: boolean;
  /** What the account still needs before it can book. */
  missing: "phone" | "name" | null; signedIn: boolean; google: boolean;
  kind?: BasketKind; organizationId?: string | null;
  /** Back from Google: carry on after "Book order". */ resume?: boolean; t: Texts;
}) {
  const router = useRouter();
  const basket = useBasket(kind);
  const save = (next: Basket) => saveBasket(next, kind);
  const ready = signedIn && !missing;
  const [saved, setSaved] = useState<string | null>(null);
  const organization = saved ?? organizationId;
  const afterSignIn: Step = kind === "business" && !organization ? "company" : "details";
  const priced = estimate(basket, catalogue);
  const [step, setStep] = useState<Step>(resume && signedIn ? (ready ? afterSignIn : "signin") : "basket");
  const [orderId, setOrderId] = useState(() => crypto.randomUUID());
  const [chosenAddress, setChosenAddress] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [slots, setSlots] = useState<{ zone: string; list: Slot[] } | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [payment, setPayment] = useState<"cash" | "online">("cash");
  const [notes, setNotes] = useState("");
  const [priceChanged, setPriceChanged] = useState(false);
  const { pending, code, run, setCode } = useAction();

  const address = addresses.find((a) => a.id === chosenAddress) ?? addresses[0];
  const zoneId = address?.zone_id;
  const { order, common } = t;

  useEffect(() => {
    if ((step !== "details" && step !== "company") || !zoneId) return;
    let current = true;
    void findSlots(zoneId).then((result) => {
      if (!current) return;
      if (result.ok) setSlots({ zone: zoneId, list: result.data });
      else setCode(result.code);
    }).catch(() => current && setCode("offline"));
    return () => { current = false; };
  }, [step, zoneId, setCode]);

  const go = (next: Step) => {
    setCode(null);
    setStep(next);
    window.scrollTo({ top: 0 });
  };
  const setQuantity = (id: string, wanted: number) => {
    const quantity = Math.min(maxQuantity[kind], Math.max(0, wanted));
    const items = { ...basket.items, [id]: quantity };
    if (!quantity) delete items[id];
    save({ serviceId: priced.service?.id ?? null, items });
  };

  async function book() {
    if (!address || !slot || !priced.service) return;
    const service = priced.service;
    const result = await run(() => bookOrder({
      orderId, serviceId: service.id, items: priced.lines.map((l) => ({ item_type_id: l.id, quantity: l.quantity })),
      addressId: address.id, slotId: slot.slot_id, pickupDate: slot.pickup_date,
      priceListId: catalogue.priceListId, paymentMethod: payment, notes,
      organizationId: kind === "business" ? organization : null,
    }));
    if (result.ok) {
      clearBasket(kind);
      setOrderId(crypto.randomUUID());
      router.push(`/${lang}/track/${result.data.order_id}`);
    } else if (result.code === "price_changed") {
      setPriceChanged(true);
      router.refresh();
    } else if (result.code === "slot_full" || result.code === "slot_unavailable") {
      setSlot(null);
      setSlots(null);
      setStep("details");
    } else if (result.code === "signed_out" || result.code === "profile_incomplete") {
      setStep("signin");
    }
  }

  const problem = code && <Notice tone="error">{errorText(code, t.errors)}</Notice>;
  const totals = (
    <dl className="space-y-1">
      <Row label={`${common.subtotal} (${priced.count})`}>{money(priced.subtotal, lang)}</Row>
      <Row label={common.deliveryFee}>{money(catalogue.deliveryFee, lang)}</Row>
      <Row label={order.estimate} strong>{money(priced.total, lang)}</Row>
    </dl>
  );

  if (step === "signin") {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <p className="rounded-2xl bg-lime px-4 py-3 font-bold">{fill(order.basketSaved, { count: priced.count })}</p>
        <Card className="p-7">
          <SignIn t={t} missing={missing} google={google} next={`/${lang}${kind === "business" ? "/business" : ""}/order?resume=1`}
            onDone={() => { router.refresh(); go(afterSignIn); }} />
        </Card>
        <Button look="quiet" className="w-full" onClick={() => go("basket")}>{common.back}</Button>
      </div>
    );
  }

  // Business details can arrive just after sign-in, so ask only when there are none.
  if (step === "company" && !organization) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="text-3xl">{t.business.details}</h1>
        <p className="text-muted">{t.business.detailsText}</p>
        <Card><BusinessForm business={null} t={t} onSaved={(id) => { setSaved(id); go("details"); }} /></Card>
        <Button look="quiet" className="w-full" onClick={() => go("basket")}>{common.back}</Button>
      </div>
    );
  }

  if (step === "details" || step === "company") {
    const days = [...new Set(slots?.list.map((s) => s.pickup_date))];
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <h1 className="text-3xl">{fill(order.step, { n: 2 })}</h1>
        <Card className="space-y-4">
          <h2 className="text-xl">{order.where}</h2>
          <div role="radiogroup" aria-label={order.where} className="space-y-2">
            {addresses.map((a) => (
              <Choice key={a.id} name="address" checked={a.id === address?.id} onChange={() => { setChosenAddress(a.id); setSlot(null); }}
                title={a.label ?? nameOf(a.zones, lang)} text={[a.district, a.street].join(lang === "ar" ? "، " : ", ")} />
            ))}
          </div>
          {adding || addresses.length === 0
            ? <AddressForm lang={lang} zones={zones} t={t} onSaved={(id) => { setChosenAddress(id); setSlot(null); setAdding(false); }} onCancel={addresses.length ? () => setAdding(false) : undefined} />
            : <Button look="outline" onClick={() => setAdding(true)}>{order.addAddress}</Button>}
        </Card>
        <Card className="space-y-4">
          <h2 className="text-xl">{order.when}</h2>
          {!zoneId ? <p className="text-muted">{order.chooseAddressFirst}</p>
            : slots?.zone !== zoneId ? (!code && <p className="text-muted">{common.loading}</p>)
            : days.length === 0 ? <p className="text-muted">{order.noSlots}</p>
            : days.map((date) => (
              <fieldset key={date} className="space-y-2">
                <legend className="font-bold">{day(date, lang)}</legend>
                <div className="flex flex-wrap gap-2">
                  {slots.list.filter((s) => s.pickup_date === date).map((s) => {
                    const active = slot?.slot_id === s.slot_id && slot.pickup_date === date;
                    return (
                      <button key={s.slot_id} type="button" aria-pressed={active} onClick={() => setSlot(s)}
                        className="min-h-12 rounded-full border-2 border-line px-5 font-bold aria-pressed:border-blue aria-pressed:bg-sky">
                        {clock(s.starts_at, lang)} – {clock(s.ends_at, lang)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
        </Card>
        <Card className="space-y-4">
          <h2 className="text-xl">{order.payment}</h2>
          <div role="radiogroup" aria-label={order.payment} className="space-y-2">
            <Choice name="payment" checked={payment === "cash"} onChange={() => setPayment("cash")} title={order.cash} text={order.cashText} />
            {onlinePayment && <Choice name="payment" checked={payment === "online"} onChange={() => setPayment("online")} title={order.online} text={order.onlineText} />}
          </div>
          <Field label={order.notes} hint={common.optional}>
            <textarea className={inputClass} rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </Card>
        {problem}
        <div className="flex flex-wrap gap-2">
          <Button className="flex-1" disabled={!address || !slot} onClick={() => go("review")}>{common.next}</Button>
          <Button look="quiet" onClick={() => go("basket")}>{common.back}</Button>
        </div>
      </div>
    );
  }

  if (step === "review" && address && slot) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <h1 className="text-3xl">{order.review}</h1>
        {priceChanged && <Notice>{order.priceChanged}</Notice>}
        <Card className="space-y-4">
          <p className="text-lg font-bold">{nameOf(priced.service, lang)}</p>
          <ul className="space-y-1">
            {priced.lines.map((line) => (
              <li key={line.id} className="flex justify-between gap-3">
                <span>{nameOf(catalogue.items.find((i) => i.id === line.id), lang)} × {line.quantity}</span>
                <span>{money(line.unitPrice * line.quantity, lang)}</span>
              </li>
            ))}
          </ul>
          <hr className="border-line" />
          {totals}
          <p className="text-muted">{order.estimateNote}</p>
        </Card>
        <Card>
          <dl className="space-y-3">
            <Row label={order.where}>{address.label ?? nameOf(address.zones, lang)}</Row>
            <Row label={order.when}>{day(slot.pickup_date, lang)}<br />{clock(slot.starts_at, lang)} – {clock(slot.ends_at, lang)}</Row>
            <Row label={order.payment}>{payment === "cash" ? order.cash : order.online}</Row>
          </dl>
        </Card>
        {!priceChanged && problem}
        <div className="flex flex-wrap gap-2">
          <Button className="flex-1" disabled={pending || !priced.count} onClick={() => { setPriceChanged(false); void book(); }}>{pending ? common.working : order.confirm}</Button>
          <Button look="quiet" disabled={pending} onClick={() => go("details")}>{common.back}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <h1 className="text-3xl">{kind === "business" ? t.business.orderTitle : order.title}</h1>
        <section className="space-y-3">
          <h2 className="text-xl">{order.service}</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {catalogue.services.map((service) => (
              <button key={service.id} type="button" aria-pressed={service.id === priced.service?.id}
                onClick={() => save({ ...basket, serviceId: service.id })}
                className="min-h-16 rounded-3xl border-2 border-line bg-white p-4 text-start aria-pressed:border-blue aria-pressed:bg-sky">
                <strong className="block">{nameOf(service, lang)}</strong>
                {service.turnaround_hours && <span className="text-sm text-muted">{fill(t.home.hours, { hours: service.turnaround_hours })}</span>}
              </button>
            ))}
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl">{order.items}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {catalogue.items.filter((item) => item.prices[priced.service?.id ?? ""]).map((item) => {
              const quantity = basket.items[item.id] ?? 0;
              const name = nameOf(item, lang);
              return (
                <li key={item.id} className="flex items-center gap-3 rounded-3xl bg-white p-3">
                  <Garment item={item} className={`flex-none ${kind === "business" ? "w-11 sm:w-16" : "w-16"}`} />
                  <div className="min-w-0 flex-1">
                    <strong className="block">{name}</strong>
                    <span className="text-muted">{money(item.prices[priced.service!.id], lang)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" aria-label={fill(order.less, { name })} disabled={!quantity} onClick={() => setQuantity(item.id, quantity - 1)}
                      className="size-11 rounded-full bg-sky text-2xl leading-none font-bold text-blue disabled:opacity-40">−</button>
                    <input inputMode="numeric" dir="ltr" aria-label={fill(order.quantity, { name })} value={quantity} onFocus={(e) => e.target.select()}
                      onChange={(e) => setQuantity(item.id, Number(latinDigits(e.target.value).replace(/\D/g, "").slice(0, 4)))}
                      className={`h-11 rounded-xl border-[1.5px] border-line bg-white text-center text-lg font-bold ${kind === "business" ? "w-16" : "w-11"}`} />
                    <button type="button" aria-label={fill(order.more, { name })} disabled={quantity >= maxQuantity[kind]} onClick={() => setQuantity(item.id, quantity + 1)}
                      className="size-11 rounded-full bg-blue text-2xl leading-none font-bold text-white">+</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <Card className="space-y-4 lg:sticky lg:top-4">
        {priced.count ? totals : <p className="text-muted">{order.empty}</p>}
        {priced.skipped > 0 && <Notice>{order.notOfferedNow}</Notice>}
        <p className="text-sm text-muted">{order.estimateNote}</p>
        <div className="hidden lg:block"><Button className="w-full" disabled={!priced.count} onClick={() => go(ready ? afterSignIn : "signin")}>{order.book}</Button></div>
      </Card>
      {/* On a phone the total and the button stay in reach while choosing. */}
      <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-4 border-t border-line bg-white px-4 py-3 lg:hidden">
        <span><span className="block text-sm text-muted">{order.estimate} ({priced.count})</span><strong className="text-xl">{money(priced.total, lang)}</strong></span>
        <Button className="flex-1" disabled={!priced.count} onClick={() => go(ready ? afterSignIn : "signin")}>{order.book}</Button>
      </div>
    </div>
  );
}

function Choice({ name, checked, onChange, title, text }: { name: string; checked: boolean; onChange: () => void; title: string; text: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-line p-4 has-checked:border-blue has-checked:bg-sky">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-5 accent-blue" />
      <span><strong className="block">{title}</strong><span className="text-muted">{text}</span></span>
    </label>
  );
}
