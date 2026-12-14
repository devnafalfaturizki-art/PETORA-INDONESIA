"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";

const updateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
  email: z.string().trim().email().max(254).optional(),
  timezone: z.string().trim().min(1).max(100),
  currency: z.string().trim().min(1).max(10),
  operatingHours: z.string().trim().max(500).optional(),
  invoiceSettings: z.string().trim().max(1000).optional(),
});

export async function updateBusinessProfileAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.BUSINESS_MANAGE);
  const parsed = updateSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || undefined,
    address: formData.get("address") || undefined,
    email: formData.get("email") || undefined,
    timezone: formData.get("timezone") || "Asia/Jakarta",
    currency: formData.get("currency") || "IDR",
    operatingHours: formData.get("operatingHours") || undefined,
    invoiceSettings: formData.get("invoiceSettings") || undefined,
  });
  if (!parsed.success) redirect("/admin?error=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const profile = await tx.businessProfile.findFirst();
      if (!profile) throw new Error("BUSINESS_PROFILE_NOT_FOUND");
      await tx.businessProfile.update({
        where: { id: profile.id },
        data: {
          name: parsed.data.name,
          phone: parsed.data.phone ?? null,
          address: parsed.data.address ?? null,
          email: parsed.data.email ?? null,
          timezone: parsed.data.timezone,
          currency: parsed.data.currency,
          operatingHours: parsed.data.operatingHours ?? null,
          invoiceSettings:
            parsed.data.invoiceSettings !== undefined
              ? (JSON.parse(parsed.data.invoiceSettings) as object)
              : undefined,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "BUSINESS_PROFILE_UPDATED",
          metadata: { businessName: parsed.data.name },
        },
      });
    });
  } catch (error) {
    console.error("Business profile update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?error=system");
  }
  redirect("/admin?businessUpdated=1");
}
