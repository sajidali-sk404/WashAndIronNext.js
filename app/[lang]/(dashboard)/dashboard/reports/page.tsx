import type { Metadata } from "next";
import { Button, Card, Empty, Field, inputClass, Row } from "@/components/ui";
import { report } from "@/features/dashboard/queries";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { money, riyadhDate } from "@/lib/format";
import { nameOf } from "@/lib/i18n";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/reports">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.reports.title };
}

const date = (value: unknown, fallback: string) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : fallback;

export default async function ReportsPage({ params, searchParams }: PageProps<"/[lang]/dashboard/reports">) {
  const { lang, t } = await pageContext(params);
  await requireRole(lang, "/dashboard/reports", ...access.reports);
  const query = await searchParams;
  const from = date(query.from, riyadhDate(-29));
  const to = date(query.to, riyadhDate());
  const rows = await report(from, to);
  const { reports } = t;
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">{reports.title}</h1>
      <form className="flex flex-wrap items-end gap-3">
        <Field label={reports.from}><input type="date" name="from" defaultValue={from} className={inputClass} /></Field>
        <Field label={reports.to}><input type="date" name="to" defaultValue={to} className={inputClass} /></Field>
        <Button type="submit">{reports.show}</Button>
      </form>
      {!rows.length ? <Empty>{reports.none}</Empty> : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((row) => (
            <Card key={row.branch_id} className="space-y-3">
              <h2 className="text-xl">{nameOf(row.branch, lang)}</h2>
              <p className="font-heading text-4xl font-bold">{money(row.delivered_total_halalas, lang)}</p>
              <p className="text-muted">{reports.sales}</p>
              <dl className="space-y-1">
                <Row label={reports.booked}>{row.orders_booked}</Row>
                <Row label={reports.delivered}>{row.orders_delivered}</Row>
                <Row label={reports.cancelled}>{row.orders_cancelled}</Row>
              </dl>
            </Card>
          ))}
        </div>
      )}
      <p className="text-muted">{reports.note}</p>
    </div>
  );
}
