"use client";
import { useState } from "react";
import { Button, Empty, inputClass, Ltr, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { showPhone } from "@/lib/format";
import { findCustomers } from "./search-action";
import type { listCustomers } from "./queries";

type Customers = Awaited<ReturnType<typeof listCustomers>>;

export function CustomerSearch({ first, t }: { first: Customers; t: Pick<Dictionary, "customers" | "dash" | "errors"> }) {
  const [list, setList] = useState(first);
  const [text, setText] = useState("");
  const { pending, code, run } = useAction();
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">{t.customers.title}</h1>
      <form className="flex max-w-lg gap-2" onSubmit={async (e) => {
        e.preventDefault();
        const result = await run(() => findCustomers(text));
        if (result.ok) setList(result.data);
      }}>
        <input type="search" className={inputClass} aria-label={t.customers.search} placeholder={t.customers.search} value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" disabled={pending}>{t.dash.find}</Button>
      </form>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      {!list.length ? <Empty>{t.customers.none}</Empty> : (
        <ul className="space-y-2">
          {list.map((customer) => (
            <li key={customer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4">
              <strong className="min-w-40">{customer.full_name}</strong>
              <a className="inline-flex min-h-11 items-center text-blue underline" href={`tel:${customer.phone}`}><Ltr>{showPhone(customer.phone)}</Ltr></a>
              <span className="text-muted">{t.customers.orders}: {customer.orders[0]?.count ?? 0}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
