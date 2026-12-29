import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { defaultLocale, hasLocale, safeNext } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

/** Google returns here with a one-time code. Sign-in then asks for a mobile number if it is missing. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const saved = (await cookies()).get("lang")?.value;
  const next = safeNext(query.get("next"), `/${saved && hasLocale(saved) ? saved : defaultLocale}/login`);
  const code = query.get("code");
  const failed = !code || Boolean((await (await createClient()).auth.exchangeCodeForSession(code)).error);
  // A path only, so the browser stays on the address it is using.
  return new Response(null, { status: 303, headers: { Location: failed ? `/${next.split("/")[1]}/login?problem=google` : next } });
}
