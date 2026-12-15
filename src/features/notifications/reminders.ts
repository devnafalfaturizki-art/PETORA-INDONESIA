import { prisma } from "@/lib/db";
import { getReminderSettings } from "@/features/notifications/settings";
import { buildNotificationDeliveries } from "@/features/notifications/delivery";

function hasDedupeKey(
  notifications: Array<{ metadata: unknown }>,
  key: string,
): boolean {
  return notifications.some((notification) => {
    if (
      typeof notification.metadata !== "object" ||
      notification.metadata === null
    ) {
      return false;
    }
    return (notification.metadata as Record<string, unknown>).dedupeKey === key;
  });
}

export async function runReminderSweep(now = new Date()) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(
        hashtext('petora-reminder-sweep')
      )
    `;
    const settings = await getReminderSettings(tx);
    let vaccinationReminders = 0;
    let appointmentReminders = 0;

    // 1. Vaccination reminders: nextDueAt has passed.
    if (settings.vaccinationEnabled) {
      const dueVaccinations = await tx.vaccinationRecord.findMany({
        where: { nextDueAt: { lte: now } },
        include: {
          pet: {
            include: {
              customerProfile: {
                include: { user: { select: { email: true } } },
              },
            },
          },
          vaccine: true,
        },
      });
      for (const record of dueVaccinations) {
        const customerProfile = record.pet.customerProfile;
        if (!customerProfile) continue;
        const key = `vaccination:${record.petId}:${record.vaccineId}:${record.nextDueAt?.toISOString()}`;
        const existing = await tx.notification.findMany({
          where: { customerProfileId: customerProfile.id },
          select: { metadata: true },
        });
        if (hasDedupeKey(existing, key)) continue;
        const notification = await tx.notification.create({
          data: {
            customerProfileId: customerProfile.id,
            createdById: record.recordedById,
            type: "VACCINATION",
            title: "Vaksinasi berikutnya",
            message: `Vaksinasi ${record.vaccine.name} untuk hewan ${record.pet.name} sudah jatuh tempo.`,
            metadata: { dedupeKey: key },
          },
        });
        await tx.notificationDelivery.createMany({
          data: buildNotificationDeliveries({
            notificationId: notification.id,
            email: customerProfile.user.email,
            phone: customerProfile.phone,
            emailEnabled: customerProfile.emailNotificationsEnabled,
            whatsappEnabled: customerProfile.whatsappNotificationsEnabled,
          }),
          skipDuplicates: true,
        });
        vaccinationReminders += 1;
      }
    }

    // 2. Appointment reminders: appointments confirmed/requested
    //    starting within the configured lead time.
    if (settings.appointmentEnabled) {
      const upcomingAppointments = await tx.appointment.findMany({
        where: {
          status: { in: ["REQUESTED", "CONFIRMED"] },
          scheduledAt: {
            gte: now,
            lte: new Date(
              now.getTime() + settings.appointmentLeadHours * 60 * 60 * 1000,
            ),
          },
        },
        include: {
          customerProfile: {
            include: { user: { select: { email: true } } },
          },
          pet: { select: { name: true } },
        },
      });
      for (const appointment of upcomingAppointments) {
        const key = `appointment:${appointment.id}`;
        const existing = await tx.notification.findMany({
          where: { customerProfileId: appointment.customerProfileId },
          select: { metadata: true },
        });
        if (hasDedupeKey(existing, key)) continue;
        const notification = await tx.notification.create({
          data: {
            customerProfileId: appointment.customerProfileId,
            createdById: appointment.createdById,
            type: "APPOINTMENT",
            title: "Appointment berikutnya",
            message: `Appointment ${appointment.id} untuk ${appointment.pet.name} dimulai ${appointment.scheduledAt.toISOString()}.`,
            metadata: { dedupeKey: key },
          },
        });
        await tx.notificationDelivery.createMany({
          data: buildNotificationDeliveries({
            notificationId: notification.id,
            email: appointment.customerProfile.user.email,
            phone: appointment.customerProfile.phone,
            emailEnabled: appointment.customerProfile.emailNotificationsEnabled,
            whatsappEnabled:
              appointment.customerProfile.whatsappNotificationsEnabled,
          }),
          skipDuplicates: true,
        });
        appointmentReminders += 1;
      }
    }

    return { vaccinationReminders, appointmentReminders };
  });
}
