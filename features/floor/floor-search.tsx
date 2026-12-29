"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, inputClass, Notice } from "@/components/ui";
import type { Dictionary } from "@/lib/dictionary";
import { latinDigits } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

/** Always ready for a barcode scanner, which types the number and presses Enter. */
export function FloorSearch({ orders, lang, t }: { orders: { id: string; number: string }[]; lang: Locale; t: Dictionary["floor"] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [missing, setMissing] = useState(false);
  return (
    <form className="space-y-2" onSubmit={(e) => {
      e.preventDefault();
      const wanted = latinDigits(text).trim().toUpperCase().replace(/^(WI-?)?/, "WI-");
      const match = orders.find((o) => o.number === wanted);
      setMissing(!match);
      if (match) router.push(`/${lang}/floor/${match.id}`);
      else setText("");
    }}>
      <div className="flex max-w-xl gap-2">
        <input autoFocus dir="ltr" className={`${inputClass} min-h-14 text-lg`} aria-label={t.scan} placeholder={t.scan} value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" className="min-h-14">{t.open}</Button>
      </div>
      {missing && <Notice tone="error">{t.notFound}</Notice>}
    </form>
  );
}
