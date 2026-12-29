import type { Metadata } from "next";
import { Empty } from "@/components/ui";
import { getAddresses, getProfile, getZones, missingFrom } from "@/features/account/queries";
import { OrderFlow } from "@/features/booking/order-flow";
import { getCatalogue } from "@/features/catalogue/queries";
import { googleEnabled } from "@/lib/google";
import { pageContext } from "@/lib/page";
import { onlinePaymentEnabled } from "@/lib/payments";

export async function generateMetadata({ params }: PageProps<"/[lang]/order">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.order.title };
}

export default async function OrderPage({ params, searchParams }: PageProps<"/[lang]/order">) {
  const { lang, t } = await pageContext(params);
  const { resume } = await searchParams;
  const [catalogue, profile, addresses, zones] = await Promise.all([getCatalogue(), getProfile(), getAddresses(), getZones()]);
  const { order, auth, account, common, errors, home, map, business } = t;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      {catalogue ? (
        <OrderFlow lang={lang} catalogue={catalogue} addresses={addresses} zones={zones} signedIn={Boolean(profile)}
          missing={missingFrom(profile)} google={googleEnabled()} resume={resume === "1"} onlinePayment={onlinePaymentEnabled()} t={{ order, auth, account, common, errors, home, map, business }} />
      ) : <Empty>{t.prices.none}</Empty>}
    </div>
  );
}
