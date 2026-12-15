"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import { REMINDER_SETTINGS_KEY } from "@/features/notifications/settings";
import { runReminderSweep } from "@/features/notifications/reminders";

const notificationSchema = z.object({
  customerProfileId: z.string().cuid(),
  type: z.enum(["APPOINTMENT", "VACCINATION", "GENERAL"]),
  title: z.string().trim().min(2).max(100),
  message: z.string().trim().min(2).max(1000),
});

const reminderSettingsSchema = z.object({
  appointmentEnabled: z.boolean(),
  vaccinationEnabled: z.boolean(),
  appointmentLeadHours: z.number().int().min(1).max(168),
});

const notificationPreferencesSchema = z.object({
  emailNotificationsEnabled: z.boolean(),
  whatsappNotificationsEnabled: z.boolean(),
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

export async function updateReminderSettingsAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const parsed = reminderSettingsSchema.safeParse({
    appointmentEnabled: formData.get("appointmentEnabled") === "true",
    vaccinationEnabled: formData.get("vaccinationEnabled") === "true",
    appointmentLeadHours: Number(formData.get("appointmentLeadHours")),
  });
  if (!parsed.success) {
    redirect("/admin?reminderSettingsError=invalid");
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.systemSetting.upsert({
        where: { key: REMINDER_SETTINGS_KEY },
        create: {
          key: REMINDER_SETTINGS_KEY,
          value: parsed.data,
        },
        update: { value: parsed.data },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "REMINDER_SETTINGS_UPDATED",
          metadata: parsed.data,
        },
      });
    });
  } catch (error) {
    console.error("Reminder settings update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?reminderSettingsError=system");
  }

  redirect("/admin?reminderSettingsUpdated=1");
}

export async function runReminderSweepAction() {
  const session = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);

  try {
    const result = await runReminderSweep();
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "REMINDER_SWEEP_RUN",
        metadata: result,
      },
    });
  } catch (error) {
    console.error("Reminder sweep failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?reminderSweepError=system");
  }

  redirect("/admin?reminderSweepCompleted=1");
}

export async function updateNotificationPreferencesAction(formData: FormData) {
  const session = await requirePermission(PERMISSIONS.CUSTOMER_PORTAL);
  const parsed = notificationPreferencesSchema.safeParse({
    emailNotificationsEnabled:
      formData.get("emailNotificationsEnabled") === "true",
    whatsappNotificationsEnabled:
      formData.get("whatsappNotificationsEnabled") === "true",
  });
  if (!parsed.success) {
    redirect("/customer?notificationPreferencesError=invalid");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const profile = await tx.customerProfile.findUnique({
        where: { userId: session.userId },
        select: { id: true },
      });
      if (!profile) throw new Error("CUSTOMER_PROFILE_NOT_FOUND");

      await tx.customerProfile.update({
        where: { id: profile.id },
        data: parsed.data,
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "NOTIFICATION_CONSENT_UPDATED",
          metadata: parsed.data,
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "CUSTOMER_PROFILE_NOT_FOUND"
    ) {
      redirect("/customer?notificationPreferencesError=profile");
    }
    console.error("Notification preferences update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?notificationPreferencesError=system");
  }

  redirect("/customer?notificationPreferencesUpdated=1");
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
