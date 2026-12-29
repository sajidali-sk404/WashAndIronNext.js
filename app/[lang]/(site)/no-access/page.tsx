import Link from "next/link";
import { buttonClass, Card } from "@/components/ui";
import { getStaff } from "@/lib/auth/require-role";
import { pageContext } from "@/lib/page";

export default async function NoAccessPage({ params }: PageProps<"/[lang]/no-access">) {
  const { lang, t } = await pageContext(params);
  const staff = await getStaff();
  return (
    <Card className="mx-auto mt-10 max-w-md space-y-4 p-8 text-center">
      <h1 className="text-2xl">{t.auth.noAccess}</h1>
      <p className="text-muted">{staff?.role === "rider" ? t.auth.riderText : t.auth.noAccessText}</p>
      <Link href={`/${lang}`} className={buttonClass()}>{t.common.home}</Link>
    </Card>
  );
}
