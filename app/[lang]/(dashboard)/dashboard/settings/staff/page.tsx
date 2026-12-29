import type { Metadata } from "next";
import { getStaffList } from "@/features/settings/queries";
import { StaffPanel } from "@/features/settings/staff-panel";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/settings/staff">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.staff.title };
}

export default async function StaffPage({ params }: PageProps<"/[lang]/dashboard/settings/staff">) {
  const { lang, t } = await pageContext(params);
  const { userId } = await requireRole(lang, "/dashboard/settings/staff", ...access.staff);
  const { staff, roles, auth, errors, common } = t;
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">{staff.title}</h1>
      <p className="text-muted">{staff.text}</p>
      <StaffPanel {...await getStaffList()} me={userId} lang={lang} t={{ staff, roles, auth, errors, common }} />
    </div>
  );
}
