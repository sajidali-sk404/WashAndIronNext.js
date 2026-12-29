"use client";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui";

// Error screens cannot load the server dictionary, so the four strings live here.
const texts = {
  ar: { title: "حدث خطأ", text: "بياناتك محفوظة. حاول مرة أخرى بعد قليل.", retry: "حاول مرة أخرى" },
  en: { title: "Something went wrong", text: "Your data is safe. Try again in a moment.", retry: "Try again" },
};

export default function ErrorScreen({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = usePathname().startsWith("/en") ? texts.en : texts.ar;
  return (
    <main id="main" className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl">{t.title}</h1>
      <p className="text-muted">{t.text}</p>
      <Button onClick={retry}>{t.retry}</Button>
    </main>
  );
}
