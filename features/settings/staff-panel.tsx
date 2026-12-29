"use client";
import { useState } from "react";
import { Badge, Button, Card, Field, inputClass, Ltr, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import { showPhone } from "@/lib/format";
import { type Locale, nameOf } from "@/lib/i18n";
import { createStaff, setStaffActive } from "./actions";
import type { getStaffList } from "./queries";

type Data = Awaited<ReturnType<typeof getStaffList>>;
type Texts = Pick<Dictionary, "staff" | "roles" | "auth" | "errors" | "common">;
const roles = ["rider", "laundry_staff", "dispatcher", "branch_manager", "owner"] as const;

export function StaffPanel({ staff, branches, me, lang, t }: Data & { me: string; lang: Locale; t: Texts }) {
  const { pending, code, run } = useAction();
  const [role, setRole] = useState<(typeof roles)[number]>("rider");
  const [created, setCreated] = useState(false);
  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <h2 className="text-xl">{t.staff.add}</h2>
        <form className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={async (e) => {
          e.preventDefault();
          const element = e.currentTarget;
          const form = new FormData(element);
          const value = (key: string) => String(form.get(key) ?? "");
          setCreated(false);
          const result = await run(() => createStaff({ phone: value("phone"), full_name: value("name"), role, branch_id: value("branch") || null }));
          if (result.ok) { setCreated(true); element.reset(); }
        }}>
          <Field label={t.auth.name}><input name="name" required maxLength={120} autoComplete="off" className={inputClass} /></Field>
          <Field label={t.auth.phone}><input name="phone" required dir="ltr" type="tel" inputMode="tel" autoComplete="off" placeholder="05XXXXXXXX" className={inputClass} /></Field>
          <Field label={t.staff.role}>
            <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value as typeof role)}>{roles.map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}</select>
          </Field>
          <Field label={t.staff.branch}>
            {role === "owner" ? <input disabled value={t.staff.allBranches} className={inputClass} />
              : <select name="branch" required className={inputClass}>{branches.map((b) => <option key={b.id} value={b.id}>{nameOf(b, lang)}</option>)}</select>}
          </Field>
          <Button type="submit" disabled={pending} className="sm:col-span-2 lg:col-span-4 lg:justify-self-start">{pending ? t.common.working : t.staff.create}</Button>
        </form>
        {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
        {created && <Notice tone="good">{t.staff.created}</Notice>}
      </Card>
      <ul className="space-y-2">
        {staff.map((person) => (
          <li key={person.user_id} className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-3xl bg-white p-4">
            <span className="min-w-44 flex-1"><strong className="block">{person.profiles?.full_name}</strong><span className="text-muted"><Ltr>{showPhone(person.profiles?.phone ?? null)}</Ltr></span></span>
            <span className="min-w-40"><strong className="block">{t.roles[person.role]}</strong><span className="text-muted">{person.branches ? nameOf(person.branches, lang) : t.staff.allBranches}</span></span>
            <Badge tone={person.active ? "lime" : "plain"}>{person.active ? t.staff.active : t.staff.inactive}</Badge>
            {person.user_id === me ? <Badge tone="blue">{t.staff.you}</Badge> : (
              <Button look="quiet" disabled={pending} aria-label={`${person.active ? t.staff.switchOff : t.staff.switchOn}: ${person.profiles?.full_name}`}
                onClick={() => run(() => setStaffActive(person.user_id, !person.active))}>{person.active ? t.staff.switchOff : t.staff.switchOn}</Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
