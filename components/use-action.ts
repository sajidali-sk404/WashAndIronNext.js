"use client";
import { useCallback, useRef, useState } from "react";
import type { Result } from "@/lib/errors";

/** Runs one server action at a time and keeps its error code. */
export function useAction() {
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const busy = useRef(false);

  const run = useCallback(async <T,>(action: () => Promise<Result<T>>): Promise<Result<T>> => {
    if (busy.current) return { ok: false, code: "busy" };
    busy.current = true;
    setPending(true);
    setCode(null);
    let result: Result<T>;
    try {
      result = await action();
    } catch {
      result = { ok: false, code: navigator.onLine ? "internal_error" : "offline" };
    }
    busy.current = false;
    setPending(false);
    if (!result.ok) setCode(result.code);
    return result;
  }, []);

  return { pending, code, setCode, run };
}
