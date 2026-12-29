import type { ComponentProps, ReactNode } from "react";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-center font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45";
const looks = {
  primary: "bg-blue text-white hover:bg-blue-dark",
  lime: "bg-lime text-navy hover:brightness-95",
  outline: "border-2 border-blue bg-white text-blue hover:bg-sky",
  quiet: "bg-sky text-navy hover:bg-line",
  danger: "border-2 border-error bg-white text-error hover:bg-rose",
};
export type Look = keyof typeof looks;

/** For links styled as buttons. */
export const buttonClass = (look: Look = "primary", extra = "") => `${base} ${looks[look]} ${extra}`;

export function Button({ look = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & { look?: Look }) {
  return <button type={type} className={buttonClass(look, className)} {...props} />;
}

export const Card = ({ className = "", ...props }: ComponentProps<"section">) => (
  <section className={`rounded-3xl bg-white p-5 ${className}`} {...props} />
);

export const inputClass =
  "block min-h-12 w-full rounded-2xl border-[1.5px] border-field bg-white px-4 py-2 text-base text-navy disabled:bg-page disabled:text-muted";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="block font-bold">
        {label} {hint && <span className="font-normal text-muted">({hint})</span>}
      </span>
      {children}
    </label>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "good"; children: ReactNode }) {
  const tones = { info: "bg-sky text-navy", error: "bg-rose text-error", good: "bg-lime text-navy" };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-2xl px-4 py-3 font-bold ${tones[tone]}`}>
      {children}
    </p>
  );
}

export function Badge({ tone = "plain", children }: { tone?: "plain" | "lime" | "blue" | "error"; children: ReactNode }) {
  const tones = { plain: "bg-line text-navy", lime: "bg-lime text-navy", blue: "bg-sky text-navy", error: "bg-rose text-error" };
  return <span className={`inline-block rounded-full px-3 py-0.5 text-sm font-bold ${tones[tone]}`}>{children}</span>;
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-3xl border-2 border-dashed border-line px-5 py-8 text-center text-muted">{children}</p>
);

/** Numbers and codes stay left-to-right inside Arabic text. */
export const Ltr = ({ children }: { children: ReactNode }) => <bdi dir="ltr">{children}</bdi>;

export function Row({ label, children, strong = false }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "text-lg font-bold" : ""}`}>
      <dt className={strong ? "" : "text-muted"}>{label}</dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}
