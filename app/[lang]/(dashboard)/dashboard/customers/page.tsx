import type { Metadata } from "next";
import { CustomerSearch } from "@/features/dashboard/customer-search";
import { listCustomers } from "@/features/dashboard/queries";
import { requireRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/customers">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.customers.title };
}

export default async function CustomersPage({ params }: PageProps<"/[lang]/dashboard/customers">) {
  const { lang, t } = await pageContext(params);
  await requireRole(lang, "/dashboard/customers", ...access.customers);
  return <CustomerSearch t={{ customers: t.customers, dash: t.dash, errors: t.errors }} first={await listCustomers("")} />;
}
