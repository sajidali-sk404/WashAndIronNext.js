import type { Metadata } from "next";
import { Empty } from "@/components/ui";
import { getAddresses, getProfile, getZones, missingFrom } from "@/features/account/queries";
import { OrderFlow } from "@/features/booking/order-flow";
import { getBusiness } from "@/features/business/queries";
import { getCatalogue } from "@/features/catalogue/queries";
import { googleEnabled } from "@/lib/google";
import { pageContext } from "@/lib/page";
import { onlinePaymentEnabled } from "@/lib/payments";

export async function generateMetadata({ params }: PageProps<"/[lang]/business/order">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.business.orderTitle };
}

export default async function BusinessOrderPage({ params, searchParams }: PageProps<"/[lang]/business/order">) {
  const { lang, t } = await pageContext(params);
  const { resume } = await searchParams;
  const [catalogue, profile, addresses, zones, organization] = await Promise.all([getCatalogue(), getProfile(), getAddresses(), getZones(), getBusiness()]);
  const { order, auth, account, common, errors, home, map, business } = t;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      {catalogue ? (
        <OrderFlow kind="business" organizationId={organization?.id ?? null} lang={lang} catalogue={catalogue} addresses={addresses} zones={zones}
          signedIn={Boolean(profile)} missing={missingFrom(profile)} google={googleEnabled()} resume={resume === "1"}
          onlinePayment={onlinePaymentEnabled()} t={{ order, auth, account, common, errors, home, map, business }} />
      ) : <Empty>{t.prices.none}</Empty>}
    </div>
  );
}
