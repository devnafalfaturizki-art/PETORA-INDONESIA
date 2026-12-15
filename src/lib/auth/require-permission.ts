import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/current-session";
import { hasPermission, type PermissionCode } from "@/lib/permissions";
import { requireModule, type ModuleName } from "@/lib/modules";

export async function requirePermission(permission: PermissionCode) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (!hasPermission(session.permissions, permission)) {
    redirect("/login?error=forbidden");
  }
  return session;
}

export async function requirePermissionForModule(
  permission: PermissionCode,
  module: ModuleName,
) {
  const session = await requirePermission(permission);
  await requireModule(module);
  return session;
}
