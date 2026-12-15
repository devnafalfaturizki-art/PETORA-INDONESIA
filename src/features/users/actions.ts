"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { revokeSessionsForUser } from "@/lib/auth/session";
import { isSystemRole, canAssignRole, canAssignPermissions } from "@/lib/role-guards";
import { hashPassword } from "@/lib/auth/password";
import {
  requirePermission,
  requirePermissionForModule,
} from "@/lib/auth/require-permission";
import {
  ensureRolePermissions,
  PERMISSIONS,
  ROLE_PERMISSION_MAP,
} from "@/lib/permissions";

const veterinarianSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  licenseNumber: z.string().trim().max(100).optional(),
});

const groomerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
});

const permissionCodeSchema = z.enum([
  "business.manage",
  "users.manage",
  "customers.manage",
  "pets.manage",
  "appointments.manage",
  "clinical.manage",
  "inventory.manage",
  "sales.manage",
  "grooming.manage",
  "inpatient.manage",
  "reports.view",
  "settings.manage",
  "notifications.manage",
  "customer.portal",
]);

const userSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  roleIds: z.array(z.string().cuid()).min(1),
});

const updateUserSchema = z.object({
  userId: z.string().cuid(),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  active: z.boolean(),
  roleIds: z.array(z.string().cuid()).min(1),
});

const roleSchema = z.object({
  name: z.string().trim().min(2).max(100),
  permissionCodes: z.array(permissionCodeSchema).min(1),
});

const updateRoleSchema = z.object({
  roleId: z.string().cuid(),
  name: z.string().trim().min(2).max(100),
  permissionCodes: z.array(permissionCodeSchema).min(1),
});

function parsePermissionCodes(values: FormDataEntryValue[]) {
  return values.flatMap((value) => {
    if (typeof value !== "string") return [];
    const parsed = permissionCodeSchema.safeParse(value);
    return parsed.success ? [parsed.data] : [];
  });
}

async function assertAssignableRoles(
  tx: Prisma.TransactionClient,
  roleIds: string[],
  actorRole: string | null,
  actorPermissions: readonly string[] = [],
) {
  for (const roleId of roleIds) {
    const role = await tx.role.findUnique({
      where: { id: roleId },
      select: { name: true, permissions: { select: { permission: { select: { code: true } } } } },
    });
    if (!role) throw new Error("ROLE_NOT_FOUND");
    if (!canAssignRole(actorRole, role.name)) throw new Error("FORBIDDEN_ROLE");
    const perms = role.permissions.map((p) => p.permission.code);
    if (!canAssignPermissions(actorRole, perms, actorPermissions)) throw new Error("FORBIDDEN_ROLE");
  }
}

async function assertNotLastActiveOwner(tx: Prisma.TransactionClient) {
  const ownerCount = await tx.user.count({
    where: {
      active: true,
      roles: { some: { role: { name: "OWNER" } } },
    },
  });
  if (ownerCount <= 1) throw new Error("LAST_ACTIVE_OWNER");
}

export async function createVeterinarianAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.USERS_MANAGE,
    "clinic",
  );

  const parsed = veterinarianSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    licenseNumber: formData.get("licenseNumber") || undefined,
  });
  if (!parsed.success) redirect("/admin?veterinarianError=invalid");

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      const role = await ensureRolePermissions(
        tx,
        "VETERINARIAN",
        ROLE_PERMISSION_MAP.VETERINARIAN,
      );
      const user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          passwordHash,
          roles: { create: { roleId: role.id } },
        },
      });
      await tx.veterinarianProfile.create({
        data: {
          userId: user.id,
          licenseNumber: parsed.data.licenseNumber,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "VETERINARIAN_CREATED",
          metadata: { veterinarianUserId: user.id },
        },
      });
    });
  } catch (error) {
    console.error("Veterinarian creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?veterinarianError=system");
  }

  redirect("/admin?veterinarianCreated=1");
}

export async function createGroomerAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.USERS_MANAGE,
    "grooming",
  );

  const parsed = groomerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/admin?groomerError=invalid");

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      const role = await ensureRolePermissions(
        tx,
        "GROOMER",
        ROLE_PERMISSION_MAP.GROOMER,
      );
      const user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          passwordHash,
          roles: { create: { roleId: role.id } },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "GROOMER_CREATED",
          metadata: { groomerUserId: user.id },
        },
      });
    });
  } catch (error) {
    console.error("Groomer creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?groomerError=system");
  }
  redirect("/admin?groomerCreated=1");
}

export async function createUserAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const actorPermissions = ROLE_PERMISSION_MAP[session.role ?? ""] ?? [];
  const parsed = userSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    roleIds: formData.getAll("roleIds"),
  });
  if (!parsed.success) redirect("/admin/users?error=invalid");

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      await assertAssignableRoles(tx, parsed.data.roleIds, session.role, actorPermissions);
      const user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          passwordHash,
          roles: {
            create: parsed.data.roleIds.map((roleId) => ({ roleId })),
          },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "USER_CREATED",
          metadata: { userId: user.id, roleIds: parsed.data.roleIds },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "FORBIDDEN_ROLE" || error.message === "ROLE_NOT_FOUND")
    ) {
      redirect("/admin/users?error=forbidden");
    }
    console.error("User creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin/users?error=system");
  }
  redirect("/admin/users?created=1");
}

export async function updateUserAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const actorPermissions = ROLE_PERMISSION_MAP[session.role ?? ""] ?? [];
  const parsed = updateUserSchema.safeParse({
    userId: formData.get("userId"),
    name: formData.get("name"),
    email: formData.get("email"),
    active: formData.get("active") === "true",
    roleIds: formData.getAll("roleIds"),
  });
  if (!parsed.success) redirect("/admin/users?error=invalid");
  if (parsed.data.userId === session.userId && (!parsed.data.active || parsed.data.roleIds.length === 0)) {
    redirect("/admin/users?error=forbidden");
  }
  if (parsed.data.userId === session.userId) {
    // prevent self-escalation: new roles must not add permissions beyond current
    const current = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });
    const currentPerms = new Set((current?.roles ?? []).flatMap((r) => r.role.permissions.map((p) => p.permission.code)));
    const newRoles = await prisma.role.findMany({
      where: { id: { in: parsed.data.roleIds } },
      include: { permissions: { include: { permission: true } } },
    });
    const newPerms = newRoles.flatMap((r) => r.permissions.map((p) => p.permission.code));
    if (newPerms.some((p) => !currentPerms.has(p))) {
      redirect("/admin/users?error=forbidden");
    }
  }
  // ADMIN cannot modify/deactivate OWNER users
  if (session.role !== "OWNER") {
    const targetRoles = await prisma.user.findUnique({
      where: { id: parsed.data.userId },
      select: { roles: { where: { role: { name: "OWNER" } } } },
    });
    if (targetRoles && targetRoles.roles.length > 0) {
      redirect("/admin/users?error=forbidden");
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      await assertAssignableRoles(tx, parsed.data.roleIds, session.role, actorPermissions);
      await tx.user.update({
        where: { id: parsed.data.userId },
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          active: parsed.data.active,
        },
      });
      await tx.userRole.deleteMany({
        where: { userId: parsed.data.userId },
      });
      await tx.userRole.createMany({
        data: parsed.data.roleIds.map((roleId) => ({
          userId: parsed.data.userId,
          roleId,
        })),
      });
      const target = await tx.user.findUnique({
        where: { id: parsed.data.userId },
        select: { id: true, roles: { where: { role: { name: "OWNER" } } } },
      });
      const targetIsOwner = !!target && target.roles.length > 0;
      const removingOwner = !parsed.data.roleIds.includes(
        (await tx.role.findFirst({ where: { name: "OWNER" }, select: { id: true } }))?.id ?? "",
      );
      if (targetIsOwner && (!parsed.data.active || removingOwner)) {
        // count other active owners excluding target
        const otherCount = await tx.user.count({
          where: {
            active: true,
            id: { not: parsed.data.userId },
            roles: { some: { role: { name: "OWNER" } } },
          },
        });
        if (otherCount < 1) throw new Error("LAST_ACTIVE_OWNER");
      }
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "USER_UPDATED",
          metadata: {
            userId: parsed.data.userId,
            active: parsed.data.active,
            roleIds: parsed.data.roleIds,
          },
        },
      });
    });
    await revokeSessionsForUser(parsed.data.userId);
  } catch (error) {
    if (error instanceof Error && error.message === "LAST_ACTIVE_OWNER") {
      redirect("/admin/users?error=forbidden");
    }
    if (
      error instanceof Error &&
      (error.message === "FORBIDDEN_ROLE" || error.message === "ROLE_NOT_FOUND")
    ) {
      redirect("/admin/users?error=forbidden");
    }
    console.error("User update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin/users?error=system");
  }
  redirect("/admin/users?updated=1");
}

export async function deactivateUserAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const userId = formData.get("userId");
  if (typeof userId !== "string" || !userId) {
    redirect("/admin/users?error=invalid");
  }
  if (userId === session.userId) {
    redirect("/admin/users?error=forbidden");
  }
  if (session.role !== "OWNER") {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { roles: { where: { role: { name: "OWNER" } } } },
    });
    if (target && target.roles.length > 0) {
      redirect("/admin/users?error=forbidden");
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: userId },
        select: { roles: { where: { role: { name: "OWNER" } } } },
      });
      if (target && target.roles.length > 0) {
        await assertNotLastActiveOwner(tx);
      }
      await tx.user.update({
        where: { id: userId },
        data: { active: false },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "USER_DEACTIVATED",
          metadata: { userId },
        },
      });
    });
    await revokeSessionsForUser(userId);
  } catch (error) {
    if (error instanceof Error && error.message === "LAST_ACTIVE_OWNER") {
      redirect("/admin/users?error=forbidden");
    }
    console.error("User deactivation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin/users?error=system");
  }
  redirect("/admin/users?deactivated=1");
}

export async function createRoleAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const actorPermissions = ROLE_PERMISSION_MAP[session.role ?? ""] ?? [];
  const permissionCodes = parsePermissionCodes(
    formData.getAll("permissionCodes"),
  );
  const parsed = roleSchema.safeParse({
    name: formData.get("name"),
    permissionCodes,
  });
  if (!parsed.success) redirect("/admin/users?error=invalid");
  if (isSystemRole(parsed.data.name)) {
    redirect("/admin/users?error=forbidden");
  }
  if (!canAssignPermissions(session.role, parsed.data.permissionCodes, actorPermissions)) {
    redirect("/admin/users?error=forbidden");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const role = await ensureRolePermissions(
        tx,
        parsed.data.name,
        parsed.data.permissionCodes,
      );
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "ROLE_CREATED",
          metadata: {
            roleId: role.id,
            permissionCodes: parsed.data.permissionCodes,
          },
        },
      });
    });
  } catch (error) {
    console.error("Role creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin/users?error=system");
  }
  redirect("/admin/users?roleCreated=1");
}

export async function updateRoleAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const actorPermissions = ROLE_PERMISSION_MAP[session.role ?? ""] ?? [];
  const permissionCodes = parsePermissionCodes(
    formData.getAll("permissionCodes"),
  );
  const parsed = updateRoleSchema.safeParse({
    roleId: formData.get("roleId"),
    name: formData.get("name"),
    permissionCodes,
  });
  if (!parsed.success) redirect("/admin/users?error=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.role.findUnique({
        where: { id: parsed.data.roleId },
        select: { name: true },
      });
      if (!existing || isSystemRole(existing.name)) {
        throw new Error("SYSTEM_ROLE_PROTECTED");
      }
      if (!canAssignPermissions(session.role, parsed.data.permissionCodes, actorPermissions)) {
        throw new Error("FORBIDDEN_ROLE");
      }
      await tx.role.update({
        where: { id: parsed.data.roleId },
        data: { name: parsed.data.name },
      });
      await tx.rolePermission.deleteMany({
        where: { roleId: parsed.data.roleId },
      });
      for (const permissionCode of parsed.data.permissionCodes) {
        const permission = await tx.permission.upsert({
          where: { code: permissionCode },
          create: { code: permissionCode },
          update: {},
        });
        await tx.rolePermission.create({
          data: {
            roleId: parsed.data.roleId,
            permissionId: permission.id,
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "ROLE_UPDATED",
          metadata: {
            roleId: parsed.data.roleId,
            permissionCodes: parsed.data.permissionCodes,
          },
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SYSTEM_ROLE_PROTECTED") {
      redirect("/admin/users?error=forbidden");
    }
    console.error("Role update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin/users?error=system");
  }
  redirect("/admin/users?roleUpdated=1");
}
