import { Prisma } from "@prisma/client";

type TransactionClient = Prisma.TransactionClient;
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export type AppointmentLike = {
  id: string;
  veterinarianProfileId: string | null;
  status: string;
  scheduledAt: Date;
  services?: Array<{
    quantity: number;
    service: { durationMinutes: number };
  }>;
};

export function intervalsOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

export function appointmentDurationMinutes(
  appointment: AppointmentLike,
): number {
  let total = 0;
  for (const service of appointment.services ?? []) {
    total += service.service.durationMinutes * service.quantity;
  }
  return total;
}

export async function findDoctorConflictWithTx(
  tx: TransactionClient,
  veterinarianProfileId: string,
  start: Date,
  end: Date,
  excludeAppointmentId?: string,
) {
  const candidates = await tx.appointment.findMany({
    where: {
      veterinarianProfileId,
      status: { notIn: ["CANCELLED", "COMPLETED"] },
      scheduledAt: { lt: end },
    },
    include: {
      services: { include: { service: true } },
    },
  });
  for (const candidate of candidates) {
    if (excludeAppointmentId && candidate.id === excludeAppointmentId) continue;
    const candidateStart = candidate.scheduledAt;
    const candidateEnd = new Date(
      candidateStart.getTime() + appointmentDurationMinutes(candidate) * 60_000,
    );
    if (intervalsOverlap(start, end, candidateStart, candidateEnd)) {
      return { id: candidate.id };
    }
  }
  return null;
}

export function canStaffManageAppointment(
  session: { role: string; permissions: string[]; veterinarianProfileId?: string | null },
  appointment: { veterinarianProfileId: string | null },
): boolean {
  if (hasPermission(session.permissions, PERMISSIONS.APPOINTMENTS_MANAGE)) return true;
  // Veterinarians may only manage their own appointments.
  if (session.role === "VETERINARIAN") {
    return (
      appointment.veterinarianProfileId !== null &&
      appointment.veterinarianProfileId === session.veterinarianProfileId
    );
  }
  return false;
}

export async function findUnassignedAppointments(tx: TransactionClient) {
  return tx.appointment.findMany({
    where: {
      veterinarianProfileId: null,
      status: { notIn: ["COMPLETED", "CANCELLED"] },
    },
    include: {
      pet: { select: { name: true } },
      services: { include: { service: true } },
    },
    orderBy: { scheduledAt: "asc" },
  });
}

export async function findDoctorSchedule(tx: TransactionClient, veterinarianProfileId: string) {
  return tx.appointment.findMany({
    where: { veterinarianProfileId, status: { notIn: ["CANCELLED"] } },
    include: {
      services: { include: { service: true } },
    },
    orderBy: { scheduledAt: "asc" },
  });
}
