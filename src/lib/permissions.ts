import type { RoleName } from "@prisma/client";

export type Portal = "admin" | "staff" | "customer";

export function canAccessPortal(role: RoleName, portal: Portal) {
  if (portal === "admin") {
    return role === "OWNER" || role === "ADMIN";
  }

  if (portal === "staff") {
    return [
      "VETERINARIAN",
      "RECEPTIONIST",
      "PETSHOP_STAFF",
      "GROOMER",
    ].includes(role);
  }

  return role === "CUSTOMER";
}

export function getHomeForRole(role: RoleName): `/${Portal}` {
  if (role === "OWNER" || role === "ADMIN") return "/admin";
  if (role === "CUSTOMER") return "/customer";
  return "/staff";
}
