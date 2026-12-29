import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass, Card } from "@/components/ui";
import { AccountPanel } from "@/features/account/account-panel";
import { getAddresses, getProfile, getZones } from "@/features/account/queries";
import { getEmail, getStaff } from "@/lib/auth/require-role";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/account">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.account.title };
}

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const { lang, t } = await pageContext(params);
  const profile = await getProfile();
  if (!profile) {
    return (
      <Card className="mx-auto mt-8 max-w-md space-y-4 p-7">
        <h1 className="text-2xl">{t.account.title}</h1>
        <p className="text-muted">{t.account.guest}</p>
        <Link href={`/${lang}/login?next=/${lang}/account`} className={buttonClass("primary", "w-full")}>{t.auth.title}</Link>
      </Card>
    );
  }
  const [addresses, zones, staff] = await Promise.all([getAddresses(), getZones(), getStaff()]);
  const { account, auth, common, errors, nav, map } = t;
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 pt-8">
      <h1 className="text-3xl">{account.title}</h1>
      <AccountPanel lang={lang} profile={profile} addresses={addresses} zones={zones} isStaff={Boolean(staff)} email={await getEmail()} t={{ account, auth, common, errors, nav, map }} />
    </div>
  );
}
