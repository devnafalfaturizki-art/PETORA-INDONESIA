"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";

const notificationSchema = z.object({
  customerProfileId: z.string().cuid(),
  type: z.enum(["APPOINTMENT", "VACCINATION", "GENERAL"]),
  title: z.string().trim().min(2).max(100),
  message: z.string().trim().min(2).max(1000),
});

export async function createNotificationAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.NOTIFICATIONS_MANAGE);

  const parsed = notificationSchema.safeParse({
    customerProfileId: formData.get("customerProfileId"),
    type: formData.get("type"),
    title: formData.get("title"),
    message: formData.get("message"),
  });
  if (!parsed.success) redirect("/admin?notificationError=invalid");

  try {
    await prisma.notification.create({
      data: {
        customerProfileId: parsed.data.customerProfileId,
        createdById: session.userId,
        type: parsed.data.type,
        title: parsed.data.title,
        message: parsed.data.message,
      },
    });
  } catch (error) {
    console.error("Notification creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?notificationError=system");
  }
  redirect("/admin?notificationCreated=1");
}

export async function markNotificationReadAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "CUSTOMER") redirect("/login?error=forbidden");

  const id = formData.get("id");
  if (typeof id !== "string") redirect("/customer?notificationError=invalid");

  const profile = await prisma.customerProfile.findUnique({
    where: { userId: session.userId },
    select: { id: true },
  });
  if (!profile) redirect("/customer?notificationError=profile");

  try {
    const notification = await prisma.notification.findUnique({
      where: { id },
      select: { customerProfileId: true },
    });
    if (!notification || notification.customerProfileId !== profile.id) {
      redirect("/customer?notificationError=forbidden");
    }
    await prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });
  } catch (error) {
    console.error("Notification update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?notificationError=system");
  }
  redirect("/customer");
}
