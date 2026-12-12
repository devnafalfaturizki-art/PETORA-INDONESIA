"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/current-session";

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

export async function createVeterinarianAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "OWNER" && session.role !== "ADMIN") {
    redirect("/login?error=forbidden");
  }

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
      const role = await tx.role.upsert({
        where: { name: "VETERINARIAN" },
        create: { name: "VETERINARIAN" },
        update: {},
      });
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
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "OWNER" && session.role !== "ADMIN") {
    redirect("/login?error=forbidden");
  }

  const parsed = groomerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/admin?groomerError=invalid");

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      const role = await tx.role.upsert({
        where: { name: "GROOMER" },
        create: { name: "GROOMER" },
        update: {},
      });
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
