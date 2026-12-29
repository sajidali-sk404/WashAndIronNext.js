"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Field, inputClass, Ltr, Notice } from "@/components/ui";
import type { Dictionary } from "@/lib/dictionary";
import { errorText, failure, type Result, success } from "@/lib/errors";
import { latinDigits, parsePhone, showPhone } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { signOut } from "../account/actions";
import { createClient } from "@/lib/supabase/client";
import { useAction } from "@/components/use-action";
import { useHydrated } from "@/components/use-hydrated";
import { saveName } from "../account/actions";

type Texts = { auth: Dictionary["auth"]; errors: Dictionary["errors"] };

function authCode(error: { status?: number; code?: string; message: string }): string {
  if (error.code === "phone_exists") return "phone_taken";
  if (error.status === 429 || /rate_limit/.test(`${error.code} ${error.message}`)) return "too_many_codes";
  return error.code === "otp_expired" || error.status === 403 ? "bad_code" : "sms_failed";
}

/**
 * Phone, code, then a name for new customers. Google can replace the first step, but
 * the rider still needs a number, so it is added and confirmed right after. The code is requested from the
 * browser, so Supabase Auth limits requests by the visitor's own address.
 */
export function SignIn({ t, onDone, next, missing = null, google = false, title, text }: {
  t: Texts; onDone: () => void; /** Where Google comes back to. */ next: string;
  missing?: "phone" | "name" | null; google?: boolean; title?: string; text?: string;
}) {
  const [step, setStep] = useState<"phone" | "code" | "name">(missing === "name" ? "name" : "phone");
  // Signed in with Google: the code adds a number to that account.
  const [adding, setAdding] = useState(missing === "phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [wait, setWait] = useState(0);
  const { pending, code: error, run, setCode: setError } = useAction();
  const number = parsePhone(phone);
  const hydrated = useHydrated();
  const phoneInput = useRef<HTMLInputElement>(null);

  // The field starts disabled, so the browser cannot focus it by itself.
  useEffect(() => { if (hydrated) phoneInput.current?.focus(); }, [hydrated]);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const send = () => run(async (): Promise<Result> => {
    if (!number) return failure("bad_phone");
    const { auth } = createClient();
    const { error } = adding ? await auth.updateUser({ phone: number }) : await auth.signInWithOtp({ phone: number });
    if (error) return failure(authCode(error));
    setStep("code");
    setWait(60);
    return success(null);
  });

  const verify = () => run(async (): Promise<Result> => {
    if (!number || !/^\d{6}$/.test(code)) return failure("bad_code");
    const supabase = createClient();
    const { data, error } = await supabase.auth.verifyOtp({ phone: number, token: code, type: adding ? "phone_change" : "sms" });
    if (error || !data.user) return failure(error ? authCode(error) : "bad_code");
    const profile = await supabase.from("profiles").select("full_name").eq("id", data.user.id).single();
    if (profile.data?.full_name) onDone();
    else {
      // Google's name is only a suggestion; the person confirms it.
      const known: unknown = data.user.user_metadata.full_name;
      if (typeof known === "string") setName(known.slice(0, 120));
      setStep("name");
    }
    return success(null);
  });

  const withGoogle = () => run(async (): Promise<Result> => {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    return error ? failure("google_failed") : success(null);
  });

  const useAnother = async () => {
    if ((await run(signOut)).ok) setAdding(false);
  };

  const finish = async () => {
    const result = await run(() => saveName(name));
    if (result.ok) onDone();
  };

  const problem = error && <Notice tone="error">{errorText(error, t.errors)}</Notice>;
  const submit = (action: () => unknown) => (event: React.FormEvent) => {
    event.preventDefault();
    void action();
  };

  if (step === "phone") {
    return (
      <form onSubmit={submit(send)} className="space-y-5" noValidate>
        <h1 className="text-2xl">{adding ? t.auth.addPhone : title ?? t.auth.title}</h1>
        <p className="text-muted">{adding ? t.auth.addPhoneText : text ?? t.auth.text}</p>
        <Field label={t.auth.phone}>
          <input className={inputClass} dir="ltr" type="tel" inputMode="tel" autoComplete="tel" placeholder="05XXXXXXXX" autoFocus ref={phoneInput} disabled={!hydrated}
            value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={error === "bad_phone"} />
        </Field>
        {problem}
        <Button type="submit" disabled={pending || !hydrated} className="w-full">{t.auth.send}</Button>
        {adding && <Button look="quiet" disabled={pending} className="w-full" onClick={useAnother}>{t.auth.another}</Button>}
        {google && !adding && (
          <>
            <p className="flex items-center gap-3 text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{t.auth.or}</p>
            <Button look="outline" disabled={pending || !hydrated} className="w-full" onClick={withGoogle}><GoogleMark />{t.auth.google}</Button>
          </>
        )}
      </form>
    );
  }
  if (step === "code") {
    return (
      <form onSubmit={submit(verify)} className="space-y-5" noValidate>
        <h1 className="text-2xl">{t.auth.codeTitle}</h1>
        <p className="text-muted">{t.auth.sentTo} <Ltr>{showPhone(number)}</Ltr></p>
        <Field label={t.auth.code}>
          <input className={`${inputClass} text-center text-2xl font-bold tracking-[0.4em]`} dir="ltr" inputMode="numeric" autoComplete="one-time-code" autoFocus
            value={code} onChange={(e) => setCode(latinDigits(e.target.value).replace(/\D/g, "").slice(0, 6))} aria-invalid={error === "bad_code"} />
        </Field>
        {problem}
        <Button type="submit" disabled={pending} className="w-full">{t.auth.verify}</Button>
        <div className="flex flex-wrap justify-between gap-2">
          <Button look="quiet" disabled={pending} onClick={() => { setStep("phone"); setCode(""); setError(null); }}>{t.auth.change}</Button>
          <Button look="quiet" disabled={pending || wait > 0} onClick={send}>
            {wait > 0 ? fill(t.auth.resendIn, { seconds: wait }) : t.auth.resend}
          </Button>
        </div>
      </form>
    );
  }
  return (
    <form onSubmit={submit(finish)} className="space-y-5" noValidate>
      <h1 className="text-2xl">{t.auth.nameTitle}</h1>
      <p className="text-muted">{t.auth.nameText}</p>
      <Field label={t.auth.name}>
        <input className={inputClass} autoComplete="name" autoFocus maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      {problem}
      <Button type="submit" disabled={pending} className="w-full">{t.auth.create}</Button>
    </form>
  );
}

/** Google's own colours, as its brand rules require. */
const GoogleMark = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
