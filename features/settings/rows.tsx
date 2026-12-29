"use client";
import { type ReactNode, useRef } from "react";
import { Badge, Button, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { saveSetting, type SettingsTable } from "./actions";

type Texts = Pick<Dictionary, "places" | "common" | "errors">;

/** Reads a form into a row. Fields named "num:x" become whole numbers. */
const readForm = (form: HTMLFormElement) =>
  Object.fromEntries([...new FormData(form)].map(([key, value]) =>
    key.startsWith("num:") ? [key.slice(4), Number(value)] : [key, value]));

export function AddRow({ table, label, extra, children, t }: { table: SettingsTable; label: string; extra?: Record<string, unknown>; children: ReactNode; t: Texts }) {
  const { pending, code, run } = useAction();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} className="space-y-3 rounded-2xl bg-page p-4" onSubmit={async (e) => {
      e.preventDefault();
      const values = { id: crypto.randomUUID(), ...extra, ...readForm(e.currentTarget) };
      if ((await run(() => saveSetting(table, "add", values))).ok) form.current?.reset();
    }}>
      <div className="flex flex-wrap items-end gap-3">
        {children}
        <Button type="submit" disabled={pending}>{label}</Button>
      </div>
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
    </form>
  );
}

export function ToggleRow({ table, id, active, name, t }: { table: SettingsTable; id: string; active: boolean; name: string; t: Texts }) {
  const { pending, code, run } = useAction();
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Badge tone={active ? "lime" : "plain"}>{active ? t.places.on : t.places.off}</Badge>
      <Button look="quiet" className="px-4" disabled={pending} aria-label={`${active ? t.places.turnOff : t.places.turnOn}: ${name}`}
        onClick={() => run(() => saveSetting(table, "change", { id, active: !active }))}>{active ? t.places.turnOff : t.places.turnOn}</Button>
      {code && <span role="alert" className="font-bold text-error">{errorText(code, t.errors)}</span>}
    </span>
  );
}
