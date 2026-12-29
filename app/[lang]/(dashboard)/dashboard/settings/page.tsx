import type { Metadata } from "next";
import { Badge, Card, Field, inputClass } from "@/components/ui";
import { PriceEditor } from "@/features/settings/price-editor";
import { getPriceSettings, priceChanges } from "@/features/settings/queries";
import { AddRow } from "@/features/settings/rows";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { dateTime, money } from "@/lib/format";
import { fill, nameOf } from "@/lib/i18n";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/settings">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.settings.title };
}

export default async function SettingsPage({ params }: PageProps<"/[lang]/dashboard/settings">) {
  const { lang, t } = await pageContext(params);
  const staff = await requireRole(lang, "/dashboard/settings", ...access.prices);
  const isOwner = staff.role === "owner";
  const { services, items, lists, current, names } = await getPriceSettings();
  const { settings, common, errors, places } = t;
  const price = (value: number | null) => (value === null ? settings.nothing : money(value, lang));
  const now = new Date().toISOString();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">{settings.title}</h1>
      <PriceEditor items={items} services={services} entries={current?.price_list_entries ?? []} fee={current?.delivery_fee_halalas ?? 0}
        canEdit={isOwner} lang={lang} t={{ settings, common, errors }} />
      {isOwner && (
        <>
          <Card className="space-y-3">
            <h2 className="text-xl">{settings.newItem}</h2>
            <p className="text-muted">{settings.newItemHint}</p>
            <AddRow table="item_types" label={common.add} extra={{ sort_order: Math.max(0, ...items.map((i) => i.sort_order)) + 1 }} t={{ places, common, errors }}>
              <Field label={settings.nameAr}><input name="name_ar" dir="rtl" required maxLength={80} className={inputClass} /></Field>
              <Field label={settings.nameEn}><input name="name_en" dir="ltr" required maxLength={80} className={inputClass} /></Field>
            </AddRow>
          </Card>
          <Card className="space-y-4">
            <h2 className="text-xl">{settings.history}</h2>
            <ol className="space-y-3">
              {lists.map((list, index) => {
                const before = lists[index + 1];
                const changes = before ? priceChanges(list, before) : [];
                return (
                  <li key={list.id} className="space-y-1 rounded-2xl bg-page p-4">
                    <p className="flex flex-wrap items-center gap-2">
                      <strong>{fill(settings.by, { name: names.get(list.published_by ?? "") || t.dash.system, date: dateTime(list.effective_from, lang) })}</strong>
                      {list.id === current?.id && <Badge tone="lime">{settings.current}</Badge>}
                      {list.effective_from > now && <Badge tone="blue">{settings.upcoming}</Badge>}
                    </p>
                    {!before && lists.length < 20 && <p className="text-muted">{settings.first}</p>}
                    {before && before.delivery_fee_halalas !== list.delivery_fee_halalas && (
                      <p className="text-muted">{fill(settings.feeChanged, { before: price(before.delivery_fee_halalas), after: price(list.delivery_fee_halalas) })}</p>
                    )}
                    {changes.map((c) => (
                      <p key={c.itemId + c.serviceId} className="text-muted">
                        {fill(settings.changed, {
                          item: nameOf(items.find((i) => i.id === c.itemId), lang), service: nameOf(services.find((s) => s.id === c.serviceId), lang),
                          before: price(c.before), after: price(c.after),
                        })}
                      </p>
                    ))}
                  </li>
                );
              })}
            </ol>
          </Card>
        </>
      )}
    </div>
  );
}
