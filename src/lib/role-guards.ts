export const SYSTEM_ROLE_NAMES = [
  "OWNER",
  "ADMIN",
  "VETERINARIAN",
  "RECEPTIONIST",
  "PETSHOP_STAFF",
  "GROOMER",
  "CUSTOMER",
] as const;

export const SENSITIVE_PERMISSIONS = [
  "business.manage",
  "settings.manage",
  "users.manage",
] as const;

export function isSystemRole(name: string): boolean {
  return (SYSTEM_ROLE_NAMES as readonly string[]).includes(name);
}

export type RoleActor = "OWNER" | "ADMIN" | "VETERINARIAN" | "RECEPTIONIST" | "PETSHOP_STAFF" | "GROOMER" | "CUSTOMER" | string | null;

export function canManageRole(actorRole: RoleActor): boolean {
  return actorRole === "OWNER";
}

export function canAssignRole(actorRole: RoleActor, targetRoleName: string): boolean {
  if (isSystemRole(targetRoleName)) {
    return canManageRole(actorRole);
  }
  return true;
}

export function canAssignPermissions(
  actorRole: RoleActor,
  permissionCodes: readonly string[],
  actorPermissions: readonly string[] = [],
): boolean {
  const isOwner = actorRole === "OWNER";
  for (const code of permissionCodes) {
    if ((SENSITIVE_PERMISSIONS as readonly string[]).includes(code) && !isOwner) {
      return false;
    }
    if (!isOwner && !actorPermissions.includes(code)) {
      return false;
    }
  }
  return true;
}
