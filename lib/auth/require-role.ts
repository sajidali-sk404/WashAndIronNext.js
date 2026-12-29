import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Locale } from "../i18n";
import type { Database } from "../supabase/database.types";
import { createClient } from "../supabase/server";

export type StaffRole = Database["public"]["Enums"]["staff_role"];
export interface Staff {
  userId: string;
  role: StaffRole;
  branchId: string | null;
}

export const getUserId = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
});

/** From the signed session. Only accounts that use Google have one. */
export async function getEmail(): Promise<string | null> {
  const { data } = await (await createClient()).auth.getClaims();
  return data?.claims.email || null;
}

/** The caller's active staff row, read on every request so a removed role stops at once. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const userId = await getUserId();
  if (!userId) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("staff_members").select("role, branch_id").eq("user_id", userId).eq("active", true).maybeSingle();
  return data ? { userId, role: data.role, branchId: data.branch_id } : null;
});

export async function hasRole(...roles: StaffRole[]): Promise<boolean> {
  const staff = await getStaff();
  return Boolean(staff && roles.includes(staff.role));
}

/** For pages: sends guests to sign-in and everyone else to the no-permission screen. */
export async function requireRole(lang: Locale, path: string, ...roles: StaffRole[]): Promise<Staff> {
  const staff = await getStaff();
  if (staff && roles.includes(staff.role)) return staff;
  redirect((await getUserId()) ? `/${lang}/no-access` : `/${lang}/login?next=/${lang}${path}`);
}

export async function requireUser(lang: Locale, path: string): Promise<string> {
  const userId = await getUserId();
  if (!userId) redirect(`/${lang}/login?next=/${lang}${path}`);
  return userId;
}

/** Where each role starts after signing in. */
export function homeFor(role: StaffRole | undefined, lang: Locale): string {
  if (role === "laundry_staff") return `/${lang}/floor`;
  if (role === "rider") return `/${lang}/no-access`;
  return role ? `/${lang}/dashboard` : `/${lang}/track`;
}
