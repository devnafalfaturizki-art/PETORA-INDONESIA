import type { Prisma } from "@prisma/client";

export type Portal = "admin" | "staff" | "customer";

export const PERMISSIONS = {
  BUSINESS_MANAGE: "business.manage",
  USERS_MANAGE: "users.manage",
  CUSTOMERS_MANAGE: "customers.manage",
  PETS_MANAGE: "pets.manage",
  APPOINTMENTS_MANAGE: "appointments.manage",
  CLINICAL_MANAGE: "clinical.manage",
  INVENTORY_MANAGE: "inventory.manage",
  SALES_MANAGE: "sales.manage",
  GROOMING_MANAGE: "grooming.manage",
  INPATIENT_MANAGE: "inpatient.manage",
  REPORTS_VIEW: "reports.view",
  SETTINGS_MANAGE: "settings.manage",
  NOTIFICATIONS_MANAGE: "notifications.manage",
  CUSTOMER_PORTAL: "customer.portal",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSION_MAP: Record<string, readonly PermissionCode[]> = {
  OWNER: Object.values(PERMISSIONS),
  ADMIN: [
    PERMISSIONS.BUSINESS_MANAGE,
    PERMISSIONS.USERS_MANAGE,
    PERMISSIONS.CUSTOMERS_MANAGE,
    PERMISSIONS.PETS_MANAGE,
    PERMISSIONS.APPOINTMENTS_MANAGE,
    PERMISSIONS.CLINICAL_MANAGE,
    PERMISSIONS.INVENTORY_MANAGE,
    PERMISSIONS.SALES_MANAGE,
    PERMISSIONS.GROOMING_MANAGE,
    PERMISSIONS.INPATIENT_MANAGE,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.SETTINGS_MANAGE,
    PERMISSIONS.NOTIFICATIONS_MANAGE,
  ],
  VETERINARIAN: [
    PERMISSIONS.APPOINTMENTS_MANAGE,
    PERMISSIONS.CLINICAL_MANAGE,
    PERMISSIONS.INPATIENT_MANAGE,
  ],
  RECEPTIONIST: [PERMISSIONS.APPOINTMENTS_MANAGE],
  PETSHOP_STAFF: [PERMISSIONS.INVENTORY_MANAGE, PERMISSIONS.SALES_MANAGE],
  GROOMER: [PERMISSIONS.GROOMING_MANAGE],
  CUSTOMER: [PERMISSIONS.CUSTOMER_PORTAL, PERMISSIONS.PETS_MANAGE],
};

export function hasPermission(
  permissions: readonly string[],
  permission: PermissionCode,
) {
  return permissions.includes(permission);
}

export function canAccessPortal(
  permissions: readonly string[],
  portal: Portal,
) {
  if (portal === "admin") {
    return (
      hasPermission(permissions, PERMISSIONS.BUSINESS_MANAGE) ||
      hasPermission(permissions, PERMISSIONS.USERS_MANAGE) ||
      hasPermission(permissions, PERMISSIONS.REPORTS_VIEW)
    );
  }

  if (portal === "staff") {
    return [
      PERMISSIONS.APPOINTMENTS_MANAGE,
      PERMISSIONS.CLINICAL_MANAGE,
      PERMISSIONS.INVENTORY_MANAGE,
      PERMISSIONS.SALES_MANAGE,
      PERMISSIONS.GROOMING_MANAGE,
      PERMISSIONS.INPATIENT_MANAGE,
    ].some((permission) => hasPermission(permissions, permission));
  }

  return hasPermission(permissions, PERMISSIONS.CUSTOMER_PORTAL);
}

export function getHomeForRole(role: string): `/${Portal}` {
  if (role === "OWNER" || role === "ADMIN") return "/admin";
  if (role === "CUSTOMER") return "/customer";
  return "/staff";
}

export async function ensureRolePermissions(
  tx: Prisma.TransactionClient,
  roleName: string,
  permissionCodes: readonly PermissionCode[],
) {
  const role = await tx.role.upsert({
    where: { name: roleName },
    create: { name: roleName },
    update: {},
  });

  for (const permissionCode of permissionCodes) {
    const permission = await tx.permission.upsert({
      where: { code: permissionCode },
      create: { code: permissionCode },
      update: {},
    });
    await tx.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: role.id,
          permissionId: permission.id,
        },
      },
      create: {
        roleId: role.id,
        permissionId: permission.id,
      },
      update: {},
    });
  }

  return role;
}
