import type en from "@/dictionaries/en.json";

export type ErrorTexts = (typeof en)["errors"];
export type ErrorCode = keyof ErrorTexts;

export type Result<T = null> = { ok: true; data: T } | { ok: false; code: string };

export const failure = (code: string) => ({ ok: false, code }) as const;
export const success = <T>(data: T) => ({ ok: true, data }) as const;

/** The database raises a stable code as the message; anything else stays private. */
export function codeOf(error: { code?: string; message: string }): string {
  if (error.code === "42501") return "not_allowed";
  if (error.code === "P0001" && /^[a-z_]+$/.test(error.message)) return error.message;
  return "internal_error";
}

export const errorText = (code: string, texts: ErrorTexts) =>
  texts[code as ErrorCode] ?? texts.internal_error;
