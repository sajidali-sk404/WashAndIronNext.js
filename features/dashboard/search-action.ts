"use server";
import { hasRole } from "@/lib/auth/require-role";
import { access } from "@/lib/auth/staff-pages";
import { failure, success } from "@/lib/errors";
import { listCustomers } from "./queries";

/** Posted as an action, so names and phone numbers never enter a URL or a log. */
export async function findCustomers(text: string) {
  if (!(await hasRole(...access.customers))) return failure("not_allowed");
  return success(await listCustomers(String(text).slice(0, 80)));
}
