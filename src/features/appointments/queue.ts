import type { AppointmentStatus, Prisma } from "@prisma/client";
import { getLocalDayRange } from "@/lib/date";

export type AppointmentQueueSummary = {
  waiting: number;
  checkedIn: number;
  inProgress: number;
  completed: number;
};

type StatusCount = {
  status: AppointmentStatus;
  _count: { _all: number };
};

export function summarizeAppointmentQueue(
  rows: readonly StatusCount[],
): AppointmentQueueSummary {
  const counts = Object.fromEntries(
    rows.map(({ status, _count }) => [status, _count._all]),
  ) as Partial<Record<AppointmentStatus, number>>;

  return {
    waiting: (counts.REQUESTED ?? 0) + (counts.CONFIRMED ?? 0),
    checkedIn: counts.CHECKED_IN ?? 0,
    inProgress: counts.IN_PROGRESS ?? 0,
    completed: counts.COMPLETED ?? 0,
  };
}

export async function getDailyAppointmentQueue(
  tx: Prisma.TransactionClient,
  baseWhere: Prisma.AppointmentWhereInput,
  timeZone: string,
  now = new Date(),
): Promise<AppointmentQueueSummary> {
  const day = getLocalDayRange(timeZone, now);
  const rows = await tx.appointment.groupBy({
    by: ["status"],
    where: {
      AND: [
        baseWhere,
        {
          scheduledAt: {
            gte: day.start,
            lt: day.end,
          },
        },
      ],
    },
    _count: { _all: true },
  });

  return summarizeAppointmentQueue(rows);
}
