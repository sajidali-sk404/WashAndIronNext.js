import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginCard } from "@/features/auth/login-card";
import { getProfile, missingFrom } from "@/features/account/queries";
import { getStaff, homeFor } from "@/lib/auth/require-role";
import { safeNext } from "@/lib/i18n";
import { googleEnabled } from "@/lib/google";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.nav.signIn };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[lang]/login">) {
  const { lang, t } = await pageContext(params);
  const { next, problem } = await searchParams;
  const profile = await getProfile();
  const target = typeof next === "string" ? next : null;
  const missing = missingFrom(profile);
  if (profile && !missing) redirect(safeNext(target, homeFor((await getStaff())?.role, lang)));
  const business = target?.startsWith(`/${lang}/business`);
  // Without a target, coming back here sends each role to its own start page.
  return (
    <div className="px-4">
      <LoginCard t={{ auth: t.auth, errors: t.errors }} next={safeNext(target, `/${lang}/login`)} missing={missing} google={googleEnabled()}
        title={business ? t.business.signIn : undefined} text={business ? t.business.signInText : undefined}
        problem={problem === "google" ? t.errors.google_failed : undefined} />
    </div>
  );
}
