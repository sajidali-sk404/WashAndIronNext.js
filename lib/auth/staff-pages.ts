import type { Dictionary } from "../dictionary";
import type { StaffRole } from "./require-role";

/** Who may open each staff page. Pages pass the same list to requireRole. */
export const access = {
  orders: ["owner", "branch_manager", "dispatcher"],
  dispatch: ["owner", "branch_manager", "dispatcher"],
  customers: ["owner", "branch_manager", "dispatcher"],
  reports: ["owner", "branch_manager"],
  floor: ["owner", "branch_manager", "laundry_staff"],
  prices: ["owner", "branch_manager", "dispatcher", "laundry_staff"],
  places: ["owner"],
  staff: ["owner"],
} satisfies Record<string, StaffRole[]>;

export const staffPages: { key: keyof typeof access & keyof Dictionary["dash"]; path: string; exact?: boolean; roles: StaffRole[] }[] = [
  { key: "orders", path: "/dashboard", exact: true, roles: access.orders },
  { key: "dispatch", path: "/dashboard/dispatch", roles: access.dispatch },
  { key: "floor", path: "/floor", roles: access.floor },
  { key: "customers", path: "/dashboard/customers", roles: access.customers },
  { key: "reports", path: "/dashboard/reports", roles: access.reports },
  { key: "prices", path: "/dashboard/settings", exact: true, roles: access.prices },
  { key: "places", path: "/dashboard/settings/places", roles: access.places },
  { key: "staff", path: "/dashboard/settings/staff", roles: access.staff },
];
