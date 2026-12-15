"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  createSessionToken,
  persistSessionToken,
  revokeSessionByToken,
  type SessionRole,
} from "@/lib/auth/session";
import { getHomeForRole, ROLE_PERMISSION_MAP } from "@/lib/permissions";
import {
  cleanupRateLimitEntries,
  createRateLimiter,
  parseClientIp,
} from "@/lib/rate-limiter";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

const setupSchema = z.object({
  ownerName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  businessName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
  modules: z
    .array(z.enum(["clinic", "petshop", "grooming", "inpatient"]))
    .min(1),
});

type UserWithRoles = Prisma.UserGetPayload<{
  include: {
    roles: {
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } };
          };
        };
      };
    };
  };
}>;

const loginAttempts = createRateLimiter({
  limit: 5,
  windowMs: 15 * 60 * 1000,
});

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    redirect("/login?error=invalid");
  }

  try {
    await cleanupRateLimitEntries();
  } catch {
    // best-effort cleanup; rate limiting still works without it
  }
  const requestHeaders = await headers();
  const ip = parseClientIp(requestHeaders.get("x-forwarded-for")) ?? "unknown";
  const key = `${ip}:${parsed.data.email.toLowerCase()}`;

  const limitResult = await loginAttempts.check(key);
  if (limitResult.limited) {
    redirect("/login?error=rate-limited");
  }
  const emailLimit = await loginAttempts.check(`email:${parsed.data.email.toLowerCase()}`);
  if (emailLimit.limited) {
    redirect("/login?error=rate-limited");
  }

  let user: UserWithRoles | null;
  try {
    user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });
  } catch (error) {
    console.error("Login failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/login?error=system");
  }

  if (
    !user ||
    !user.active ||
    !(await verifyPassword(parsed.data.password, user.passwordHash))
  ) {
    redirect("/login?error=credentials");
  }

  const role = user.roles
    .map((userRole) => userRole.role)
    .sort(
      (a, b) =>
        [
          "OWNER",
          "ADMIN",
          "VETERINARIAN",
          "RECEPTIONIST",
          "PETSHOP_STAFF",
          "GROOMER",
          "CUSTOMER",
        ].indexOf(a.name) -
        [
          "OWNER",
          "ADMIN",
          "VETERINARIAN",
          "RECEPTIONIST",
          "PETSHOP_STAFF",
          "GROOMER",
          "CUSTOMER",
        ].indexOf(b.name),
    )[0]?.name;
  if (!role) redirect("/login?error=no-role");
  const permissions = [
    ...new Set(
      user.roles.flatMap((userRole) =>
        userRole.role.permissions.map(
          (rolePermission) => rolePermission.permission.code,
        ),
      ),
    ),
  ];

  try {
    const token = await createSessionToken(
      user.id,
      role as SessionRole,
      permissions,
    );
    const cookieStore = await cookies();
    cookieStore.set("petora_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 8,
      path: "/",
    });

    try {
      await persistSessionToken(user.id, token);
    } catch (error) {
      console.error("Session persistence failed", {
        error: error instanceof Error ? error.name : "UnknownError",
      });
    }

    await prisma.auditLog.create({
      data: { actorId: user.id, action: "AUTH_LOGIN" },
    });
  } catch (error) {
    console.error("Login session failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/login?error=system");
  }

  redirect(getHomeForRole(role));
}

export async function logoutAction() {
  const cookieStore = await cookies();
  const token = cookieStore.get("petora_session")?.value;
  if (token) {
    try {
      await revokeSessionByToken(token);
    } catch (error) {
      console.error("Session revocation failed", {
        error: error instanceof Error ? error.name : "UnknownError",
      });
    }
  }
  cookieStore.delete("petora_session");
  redirect("/login");
}

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12).max(128),
});

export async function changePasswordAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
  });
  if (!parsed.success) redirect("/login?error=invalid");

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { passwordHash: true },
    });
    if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
      redirect("/login?error=invalid");
    }
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: session.userId },
        data: {
          passwordHash: await hashPassword(parsed.data.newPassword),
          passwordChangedAt: new Date(),
        },
      });
      await tx.session.updateMany({
        where: { userId: session.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "PASSWORD_CHANGED",
        },
      });
    });
  } catch (error) {
    console.error("Password change failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/login?error=system");
  }
  redirect("/admin");
}

export async function setupAction(formData: FormData) {
  const parsed = setupSchema.safeParse({
    ownerName: formData.get("ownerName"),
    email: formData.get("email"),
    password: formData.get("password"),
    businessName: formData.get("businessName"),
    phone: formData.get("phone") || undefined,
    address: formData.get("address") || undefined,
    modules: formData.getAll("modules"),
  });

  if (!parsed.success) {
    redirect("/setup?error=invalid");
  }

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    const result = await prisma.$transaction(async (tx) => {
      const installation = await tx.installation.upsert({
        where: { id: 1 },
        create: { id: 1, status: "PENDING" },
        update: {},
      });

      const lockedInstallation = await tx.$queryRaw<
        Array<{ status: string }>
      >`SELECT status FROM installations WHERE id = 1 FOR UPDATE`;

      if (
        installation.status !== "PENDING" ||
        lockedInstallation[0]?.status !== "PENDING"
      ) {
        throw new Error("SETUP_ALREADY_COMPLETED");
      }

      const ownerRole = await tx.role.upsert({
        where: { name: "OWNER" },
        create: { name: "OWNER" },
        update: {},
      });

      for (const permissionCode of ROLE_PERMISSION_MAP.OWNER) {
        const permission = await tx.permission.upsert({
          where: { code: permissionCode },
          create: { code: permissionCode },
          update: {},
        });
        await tx.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: ownerRole.id,
              permissionId: permission.id,
            },
          },
          create: {
            roleId: ownerRole.id,
            permissionId: permission.id,
          },
          update: {},
        });
      }

      const user = await tx.user.create({
        data: {
          name: parsed.data.ownerName,
          email: parsed.data.email.toLowerCase(),
          passwordHash,
          roles: {
            create: { roleId: ownerRole.id },
          },
        },
      });

      await tx.businessProfile.create({
        data: {
          name: parsed.data.businessName,
          phone: parsed.data.phone,
          address: parsed.data.address,
        },
      });

      await tx.systemSetting.create({
        data: {
          key: "enabled_modules",
          value: parsed.data.modules,
        },
      });

      await tx.installation.update({
        where: { id: 1 },
        data: { status: "COMPLETED", completedAt: new Date() },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "INSTALLATION_COMPLETED",
          metadata: { businessName: parsed.data.businessName },
        },
      });

      return user;
    });

    const token = await createSessionToken(
      result.id,
      "OWNER",
      ROLE_PERMISSION_MAP.OWNER,
    );
    const cookieStore = await cookies();
    cookieStore.set("petora_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 8,
      path: "/",
    });
    try {
      await persistSessionToken(result.id, token);
    } catch (error) {
      console.error("Session persistence failed", {
        error: error instanceof Error ? error.name : "UnknownError",
      });
    }
  } catch (error) {
    console.error("Setup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/setup?error=system");
  }

  redirect("/admin");
}
