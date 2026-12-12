import type { GroomingStatus, InpatientStatus } from "@prisma/client";

const groomingTransitions: Record<GroomingStatus, readonly GroomingStatus[]> = {
  REQUESTED: ["CHECKED_IN", "CANCELLED"],
  CHECKED_IN: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const inpatientTransitions: Record<
  InpatientStatus,
  readonly InpatientStatus[]
> = {
  ADMITTED: ["MONITORING", "DISCHARGED", "CANCELLED"],
  MONITORING: ["DISCHARGED", "CANCELLED"],
  DISCHARGED: [],
  CANCELLED: [],
};

export function canTransitionGrooming(
  current: GroomingStatus,
  next: GroomingStatus,
) {
  return groomingTransitions[current].includes(next);
}

export function canTransitionInpatient(
  current: InpatientStatus,
  next: InpatientStatus,
) {
  return inpatientTransitions[current].includes(next);
}
