"use client";
import { Card, Notice } from "@/components/ui";
import type { Dictionary } from "@/lib/dictionary";
import { SignIn } from "./sign-in";

/** A full page load after sign-in, so every server part sees the new session. */
export function LoginCard({ t, next, missing, google, title, text, problem }: {
  t: { auth: Dictionary["auth"]; errors: Dictionary["errors"] }; next: string;
  missing: "phone" | "name" | null; google: boolean; title?: string; text?: string; problem?: string;
}) {
  return (
    <Card className="mx-auto mt-8 max-w-md p-7">
      {problem && <div className="mb-5"><Notice tone="error">{problem}</Notice></div>}
      <SignIn t={t} missing={missing} google={google} next={next} title={title} text={text} onDone={() => window.location.assign(next)} />
    </Card>
  );
}
