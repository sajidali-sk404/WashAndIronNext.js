import "server-only";
import { refresh } from "next/cache";
import { codeOf, failure, type Result, success } from "../errors";
import { getUserId, hasRole, type StaffRole } from "../auth/require-role";
import type { Database } from "./database.types";
import { createClient } from "./server";

type Functions = Database["public"]["Functions"];

/**
 * Calls a workflow function for a signed-in user, then refreshes the page.
 * Roles are checked here for a clear answer and again by the database.
 */
export async function callRpc<N extends keyof Functions>(
  name: N,
  args: Functions[N]["Args"],
  roles?: StaffRole[],
): Promise<Result<Functions[N]["Returns"]>> {
  if (!(await getUserId())) return failure("signed_out");
  if (roles && !(await hasRole(...roles))) return failure("not_allowed");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(name, args as never);
  if (error) return failure(codeOf(error));
  refresh();
  return success(data as Functions[N]["Returns"]);
}

/** Calls an Edge Function with the user's own session. */
export async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<Result<T>> {
  if (!(await getUserId())) return failure("signed_out");
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return success(data as T);
  const response = (error as { context?: Response }).context;
  const code = await response?.json?.().then((b: { code?: string }) => b.code).catch(() => null);
  return failure(code ?? "internal_error");
}
