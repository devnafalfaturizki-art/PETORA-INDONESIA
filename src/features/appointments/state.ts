import type { AppointmentStatus } from "@prisma/client";

const allowedTransitions: Record<
  AppointmentStatus,
  readonly AppointmentStatus[]
> = {
  REQUESTED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED"],
  CHECKED_IN: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionAppointment(
  current: AppointmentStatus,
  next: AppointmentStatus,
) {
  return allowedTransitions[current].includes(next);
}
