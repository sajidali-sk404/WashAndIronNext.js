import type { Metadata } from "next";
import { Notice } from "@/components/ui";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.legal.privacyTitle };
}

export default async function LegalPage({ params }: PageProps<"/[lang]/privacy">) {
  const { t } = await pageContext(params);
  const { legal } = t;
  return (
    <article className="mx-auto max-w-2xl space-y-5 px-4 pt-8 text-lg">
      <h1 className="text-3xl">{legal.privacyTitle}</h1>
      <Notice>{legal.draft}</Notice>
      {[legal.privacy1, legal.privacy2, legal.privacy3, legal.privacy4].map((text) => <p key={text}>{text}</p>)}
    </article>
  );
}
