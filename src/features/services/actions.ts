"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermissionForModule } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";

const serviceSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  price: z.coerce.number().positive().max(100000000),
  durationMinutes: z.coerce.number().int().positive().max(1440),
});

export async function createServiceAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.SETTINGS_MANAGE,
    "clinic",
  );

  const parsed = serviceSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    price: formData.get("price"),
    durationMinutes: formData.get("durationMinutes"),
  });
  if (!parsed.success) redirect("/admin?serviceError=invalid");

  try {
    await prisma.service.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        price: parsed.data.price,
        durationMinutes: parsed.data.durationMinutes,
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "SERVICE_CREATED",
        metadata: { name: parsed.data.name },
      },
    });
  } catch (error) {
    console.error("Service creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?serviceError=system");
  }

  redirect("/admin?serviceCreated=1");
}
