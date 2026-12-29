import { supabaseUrl } from "@/lib/env";

const drawings = {
  thobe: { bg: "#8FA6F5", fill: "#FFFFFF", line: "#B9C0D8", shape: "M40 14 Q50 19 60 14 L72 20 L89 53 L78 58 L69 42 L73 91 Q50 95 27 91 L31 42 L22 58 L11 53 L28 20 Z", detail: "M50 17 L50 46 M41 14 L50 23 L59 14" },
  shemagh: { bg: "#E8E6FB", fill: "#FFFFFF", line: "#C2302A", shape: "M18 24 Q50 29 82 24 L84 72 L50 91 L16 72 Z", detail: "M18 38 H82 M17 50 H83 M17 62 H83 M30 26 V79 M43 27 V87 M57 27 V87 M70 26 V79" },
  ghutra: { bg: "#E1F5F0", fill: "#FFFFFF", line: "#C9D2E6", shape: "M18 24 Q50 29 82 24 L84 72 L50 91 L16 72 Z", detail: "M18 24 L50 60 L82 24 M50 60 V90" },
  bisht: { bg: "#F1E6CF", fill: "#3A2A1E", line: "#D0A646", shape: "M40 12 Q50 17 60 12 L79 20 L91 87 Q50 94 9 87 L21 20 Z", detail: "M43 13 L46 90 M57 13 L54 90 M40 12 Q50 22 60 12" },
  shirt: { bg: "#DDF5A4", fill: "#4F8FD9", line: "#2A5F9E", shape: "M38 22 Q50 28 62 22 L74 27 L91 49 L79 58 L70 49 L70 84 Q50 87 30 84 L30 49 L21 58 L9 49 L26 27 Z", detail: "M50 26 L50 85 M39 22 L50 33 L61 22" },
  suit: { bg: "#E8E6FB", fill: "#33415F", line: "#A9B5CF", shape: "M37 14 L63 14 L76 20 L88 56 L77 61 L69 44 L70 90 Q50 93 30 90 L31 44 L23 61 L12 56 L24 20 Z", detail: "M37 14 L50 50 L63 14 M50 50 V91 M38 66 H44 M56 66 H62" },
  abaya: { bg: "#E1F5F0", fill: "#20202A", line: "#5A5A6B", shape: "M42 12 Q50 17 58 12 L70 19 L93 62 L80 69 L71 50 L81 91 Q50 96 19 91 L29 50 L20 69 L7 62 L30 19 Z", detail: "M50 15 L50 93 M42 12 L50 30 L58 12" },
  blanket: { bg: "#C9D8FF", fill: "#2F54EB", line: "#C8F169", shape: "M14 30 Q50 22 86 30 L88 44 L86 58 L88 78 Q50 86 12 78 L14 58 L12 44 Z", detail: "M13 44 Q50 37 87 44 M14 58 Q50 52 86 58 M20 72 Q50 78 80 72" },
};

// Drawn for types without a photo or a drawing of their own.
const plain = { bg: "#EDF1FF", fill: "#FFFFFF", line: "#8492B0", shape: drawings.shirt.shape, detail: drawings.shirt.detail };

export const catalogueUrl = (path: string) => `${supabaseUrl}/storage/v1/object/public/catalogue/${path}`;

/** The owner's catalogue image, or a drawing chosen by the English name. Never a pickup photo. */
export function Garment({ item, alt = "", className = "" }: {
  item: { name_en: string; image_path: string | null } | null | undefined;
  alt?: string;
  className?: string;
}) {
  if (item?.image_path) {
    return <img src={catalogueUrl(item.image_path)} alt={alt} loading="lazy" className={`aspect-square rounded-2xl object-cover ${className}`} />;
  }
  const d = drawings[item?.name_en.trim().toLowerCase() as keyof typeof drawings] ?? plain;
  return (
    <span className={`flex aspect-square items-center justify-center overflow-hidden rounded-2xl ${className}`} style={{ background: d.bg }}>
      <svg viewBox="0 0 100 100" className="size-[88%]" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
        <path d={d.shape} fill={d.fill} stroke={d.line} strokeWidth="1.5" strokeLinejoin="round" />
        <path d={d.detail} fill="none" stroke={d.line} strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}
