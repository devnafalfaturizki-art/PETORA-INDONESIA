export const SYSTEM_ROLE_NAMES = [
  "OWNER",
  "ADMIN",
  "VETERINARIAN",
  "RECEPTIONIST",
  "GROOMER",
  "CUSTOMER",
] as const;

export function isSystemRole(name: string): boolean {
  return (SYSTEM_ROLE_NAMES as readonly string[]).includes(name);
}

export type RoleActor = "OWNER" | "ADMIN" | "VETERINARIAN" | "RECEPTIONIST" | "PETSHOP_STAFF" | "GROOMER" | "CUSTOMER" | string | null;

/**
 * Only the OWNER role may manage system roles (OWNER, ADMIN, ...).
 */
export function canManageRole(actorRole: RoleActor, targetRoleName: string): boolean {
  if (actorRole === "OWNER") return true;
  if (actorRole === "ADMIN") return false;
  return false;
}

/**
 * A role may only be assigned to a user when the actor is allowed:
 * - the target is not a system role unless the actor is OWNER.
 * - self-demotion is rejected by callers (target user === actor).
 */
export function canAssignRole(actorRole: RoleActor, targetRoleName: string): boolean {
  if (isSystemRole(targetRoleName)) {
    return canManageRole(actorRole, targetRoleName);
  }
  return true;
}
