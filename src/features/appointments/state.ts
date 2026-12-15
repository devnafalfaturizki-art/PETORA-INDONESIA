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

export function canRescheduleAppointment(current: AppointmentStatus) {
  return current === "REQUESTED" || current === "CONFIRMED";
}

export function canCustomerCancelAppointment(
  current: AppointmentStatus,
  scheduledAt: Date,
  now = new Date(),
) {
  return (
    (current === "REQUESTED" || current === "CONFIRMED") &&
    scheduledAt.getTime() > now.getTime()
  );
}
