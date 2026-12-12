import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/current-session";
import { hasPermission, type PermissionCode } from "@/lib/permissions";

export async function requirePermission(permission: PermissionCode) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (!hasPermission(session.permissions, permission)) {
    redirect("/login?error=forbidden");
  }
  return session;
}
