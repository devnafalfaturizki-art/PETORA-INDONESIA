"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";
import {
  canTransitionGrooming,
  canTransitionInpatient,
} from "@/features/operations/state";

const groomingSchema = z.object({
  petId: z.string().cuid(),
  serviceName: z.string().trim().min(2).max(100),
  scheduledAt: z.coerce
    .date()
    .refine(
      (date) => date.getTime() > Date.now(),
      "Scheduled time must be in the future",
    ),
  notes: z.string().trim().max(1000).optional(),
});

const inpatientSchema = z.object({
  petId: z.string().cuid(),
  kennel: z.string().trim().min(1).max(100),
  monitoringNotes: z.string().trim().max(2000).optional(),
});

const statusSchema = z.object({
  id: z.string().cuid(),
  status: z.enum([
    "REQUESTED",
    "CHECKED_IN",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
  ]),
});

const inpatientStatusSchema = z.object({
  id: z.string().cuid(),
  status: z.enum(["ADMITTED", "MONITORING", "DISCHARGED", "CANCELLED"]),
  monitoringNotes: z.string().trim().max(2000).optional(),
});

async function requireOperationsRole(
  allowedRoles: Array<"OWNER" | "ADMIN" | "GROOMER" | "VETERINARIAN">,
) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (!allowedRoles.some((role) => role === session.role)) {
    redirect("/login?error=forbidden");
  }
  return session;
}

export async function createGroomingAction(formData: FormData) {
  const session = await requireOperationsRole(["OWNER", "ADMIN", "GROOMER"]);
  const parsed = groomingSchema.safeParse({
    petId: formData.get("petId"),
    serviceName: formData.get("serviceName"),
    scheduledAt: formData.get("scheduledAt"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) redirect("/staff?operationError=invalid");

  try {
    const pet = await prisma.pet.findUnique({
      where: { id: parsed.data.petId },
      select: { customerProfileId: true, active: true },
    });
    if (!pet?.active) redirect("/staff?operationError=pet");

    await prisma.$transaction(async (tx) => {
      const job = await tx.groomingJob.create({
        data: {
          customerProfileId: pet.customerProfileId,
          petId: parsed.data.petId,
          createdById: session.userId,
          serviceName: parsed.data.serviceName,
          scheduledAt: parsed.data.scheduledAt,
          notes: parsed.data.notes,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "GROOMING_CREATED",
          metadata: { groomingJobId: job.id },
        },
      });
    });
  } catch (error) {
    console.error("Grooming creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?operationError=system");
  }
  redirect("/staff?operationCreated=1");
}

export async function updateGroomingStatusAction(formData: FormData) {
  const session = await requireOperationsRole(["OWNER", "ADMIN", "GROOMER"]);
  const parsed = statusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) redirect("/staff?operationError=invalid");

  let current;
  try {
    current = await prisma.groomingJob.findUnique({
      where: { id: parsed.data.id },
      select: { status: true },
    });
  } catch (error) {
    console.error("Grooming lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?operationError=system");
  }

  if (!current) redirect("/staff?operationError=not-found");
  if (!canTransitionGrooming(current.status, parsed.data.status)) {
    redirect("/staff?operationError=transition");
  }

  try {
    const updated = await prisma.groomingJob.updateMany({
      where: { id: parsed.data.id, status: current.status },
      data: { status: parsed.data.status },
    });
    if (updated.count !== 1) {
      throw new Error("GROOMING_STATUS_CONFLICT");
    }
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "GROOMING_STATUS_CHANGED",
        metadata: { groomingJobId: parsed.data.id, status: parsed.data.status },
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "GROOMING_STATUS_CONFLICT"
    ) {
      redirect("/staff?operationError=transition");
    }
    console.error("Grooming status update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?operationError=system");
  }
  redirect("/staff?operationUpdated=1");
}

export async function createInpatientAction(formData: FormData) {
  const session = await requireOperationsRole([
    "OWNER",
    "ADMIN",
    "VETERINARIAN",
  ]);
  const parsed = inpatientSchema.safeParse({
    petId: formData.get("petId"),
    kennel: formData.get("kennel"),
    monitoringNotes: formData.get("monitoringNotes") || undefined,
  });
  if (!parsed.success) redirect("/staff?operationError=invalid");

  try {
    const pet = await prisma.pet.findUnique({
      where: { id: parsed.data.petId },
      select: { customerProfileId: true, active: true },
    });
    if (!pet?.active) redirect("/staff?operationError=pet");

    await prisma.$transaction(async (tx) => {
      const stay = await tx.inpatientStay.create({
        data: {
          customerProfileId: pet.customerProfileId,
          petId: parsed.data.petId,
          createdById: session.userId,
          kennel: parsed.data.kennel,
          monitoringNotes: parsed.data.monitoringNotes,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "INPATIENT_ADMITTED",
          metadata: { inpatientStayId: stay.id },
        },
      });
    });
  } catch (error) {
    console.error("Inpatient admission failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?operationError=system");
  }
  redirect("/staff?operationCreated=1");
}

export async function updateInpatientAction(formData: FormData) {
  const session = await requireOperationsRole([
    "OWNER",
    "ADMIN",
    "VETERINARIAN",
  ]);
  const parsed = inpatientStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    monitoringNotes: formData.get("monitoringNotes") || undefined,
  });
  if (!parsed.success) redirect("/staff?operationError=invalid");

  let current;
  try {
    current = await prisma.inpatientStay.findUnique({
      where: { id: parsed.data.id },
      select: { status: true },
    });
  } catch (error) {
    console.error("Inpatient lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?operationError=system");
  }

  if (!current) redirect("/staff?operationError=not-found");
  if (!canTransitionInpatient(current.status, parsed.data.status)) {
    redirect("/staff?operationError=transition");
  }

  try {
    const updated = await prisma.inpatientStay.updateMany({
      where: { id: parsed.data.id, status: current.status },
      data: {
        status: parsed.data.status,
        monitoringNotes: parsed.data.monitoringNotes,
        dischargedAt:
          parsed.data.status === "DISCHARGED" ? new Date() : undefined,
      },
    });
    if (updated.count !== 1) {
      throw new Error("INPATIENT_STATUS_CONFLICT");
    }
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "INPATIENT_STATUS_CHANGED",
        metadata: {
          inpatientStayId: parsed.data.id,
          status: parsed.data.status,
        },
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INPATIENT_STATUS_CONFLICT"
    ) {
      redirect("/staff?operationError=transition");
    }
    console.error("Inpatient update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?operationError=system");
  }
  redirect("/staff?operationUpdated=1");
}
