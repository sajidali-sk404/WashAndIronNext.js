import type { Metadata } from "next";
import { Notice } from "@/components/ui";
import { pageContext } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  return { title: (await pageContext(params)).t.legal.termsTitle };
}

export default async function LegalPage({ params }: PageProps<"/[lang]/terms">) {
  const { t } = await pageContext(params);
  const { legal } = t;
  return (
    <article className="mx-auto max-w-2xl space-y-5 px-4 pt-8 text-lg">
      <h1 className="text-3xl">{legal.termsTitle}</h1>
      <Notice>{legal.draft}</Notice>
      {[legal.terms1, legal.terms2, legal.terms3, legal.terms4].map((text) => <p key={text}>{text}</p>)}
    </article>
  );
}
