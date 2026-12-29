import { StaffShell } from "@/components/staff-shell";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { pageContext } from "@/lib/page";

export default async function StaffLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang, t } = await pageContext(params);
  const staff = await requireRole(lang, "/dashboard", ...access.prices);
  return <StaffShell staff={staff} lang={lang} t={t}>{children}</StaffShell>;
}
