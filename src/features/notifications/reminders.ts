import { prisma } from "@/lib/db";

function hasDedupeKey(
  notifications: Array<{ metadata: unknown }>,
  key: string,
): boolean {
  return notifications.some((notification) => {
    if (typeof notification.metadata !== "object" || notification.metadata === null) {
      return false;
    }
    return (
      (notification.metadata as Record<string, unknown>).dedupeKey === key
    );
  });
}

export async function runReminderSweep(now = new Date()) {
  // 1. Vaccination reminders: nextDueAt has passed.
  const dueVaccinations = await prisma.vaccinationRecord.findMany({
    where: { nextDueAt: { lte: now } },
    include: {
      pet: { include: { customerProfile: true } },
      vaccine: true,
    },
  });
  for (const record of dueVaccinations) {
    const customerProfile = record.pet.customerProfile;
    if (!customerProfile) continue;
    const key = `vaccination:${record.petId}:${record.vaccineId}:${record.nextDueAt?.toISOString()}`;
    const existing = await prisma.notification.findMany({
      where: { customerProfileId: customerProfile.id },
      select: { metadata: true },
    });
    if (hasDedupeKey(existing, key)) continue;
    await prisma.notification.create({
      data: {
        customerProfileId: customerProfile.id,
        createdById: record.recordedById,
        type: "VACCINATION",
        title: "Vaksinasi berikutnya",
        message: `Vaksinasi ${record.vaccine.name} untuk hewan ${record.pet.name} sudah jatuh tempo.`,
        metadata: { dedupeKey: key },
      },
    });
  }

  // 2. Appointment reminders: appointments confirmed/requested
  //    starting within the next 24 hours.
  const upcomingAppointments = await prisma.appointment.findMany({
    where: {
      status: { in: ["REQUESTED", "CONFIRMED"] },
      scheduledAt: { gte: now, lte: new Date(now.getTime() + 24 * 60 * 60 * 1000) },
    },
    include: { customerProfile: true, pet: { select: { name: true } } },
  });
  for (const appointment of upcomingAppointments) {
    const key = `appointment:${appointment.id}`;
    const existing = await prisma.notification.findMany({
      where: { customerProfileId: appointment.customerProfileId },
      select: { metadata: true },
    });
    if (hasDedupeKey(existing, key)) continue;
    await prisma.notification.create({
      data: {
        customerProfileId: appointment.customerProfileId,
        createdById: appointment.createdById,
        type: "APPOINTMENT",
        title: "Appointment berikutnya",
        message: `Appointment ${appointment.id} untuk ${appointment.pet.name} dimulai ${appointment.scheduledAt.toISOString()}.`,
        metadata: { dedupeKey: key },
      },
    });
  }

  return { vaccinationReminders: dueVaccinations.length, appointmentReminders: upcomingAppointments.length };
}
