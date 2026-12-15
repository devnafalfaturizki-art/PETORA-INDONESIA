"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermissionForModule } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import {
  canCustomerCancelAppointment,
  canRescheduleAppointment,
  canTransitionAppointment,
} from "@/features/appointments/state";
import {
  appointmentDurationMinutes,
  canStaffManageAppointment,
  findDoctorConflictWithTx,
} from "@/features/appointments/assignment";

const appointmentSchema = z.object({
  petId: z.string().cuid(),
  serviceId: z.string().cuid(),
  scheduledAt: z.coerce
    .date()
    .refine(
      (date) => date.getTime() > Date.now(),
      "Scheduled time must be in the future",
    ),
  notes: z.string().trim().max(1000).optional(),
});

const statusSchema = z.object({
  appointmentId: z.string().cuid(),
  status: z.enum([
    "REQUESTED",
    "CONFIRMED",
    "CHECKED_IN",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
  ]),
});

export async function createAppointmentAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.CUSTOMER_PORTAL,
    "clinic",
  );

  const parsed = appointmentSchema.safeParse({
    petId: formData.get("petId"),
    serviceId: formData.get("serviceId"),
    scheduledAt: formData.get("scheduledAt"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) redirect("/customer?appointmentError=invalid");

  let profile;
  try {
    profile = await prisma.customerProfile.findUnique({
      where: { userId: session.userId },
      select: { id: true },
    });
  } catch (error) {
    console.error("Customer profile lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?appointmentError=system");
  }
  if (!profile) redirect("/customer?appointmentError=profile");

  let pet;
  try {
    pet = await prisma.pet.findFirst({
      where: {
        id: parsed.data.petId,
        customerProfileId: profile.id,
        active: true,
      },
      select: { id: true },
    });
  } catch (error) {
    console.error("Pet lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?appointmentError=system");
  }
  if (!pet) redirect("/customer?appointmentError=forbidden");

  let service;
  try {
    service = await prisma.service.findFirst({
      where: { id: parsed.data.serviceId, active: true },
      select: { id: true, price: true },
    });
  } catch (error) {
    console.error("Service lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?appointmentError=system");
  }
  if (!service) redirect("/customer?appointmentError=service");

  try {
    await prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.create({
        data: {
          customerProfileId: profile.id,
          petId: pet.id,
          createdById: session.userId,
          scheduledAt: parsed.data.scheduledAt,
          notes: parsed.data.notes,
        },
      });
      await tx.appointmentService.create({
        data: {
          appointmentId: appointment.id,
          serviceId: service.id,
          price: service.price,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "APPOINTMENT_CREATED",
          metadata: { appointmentId: appointment.id },
        },
      });
    });
  } catch (error) {
    console.error("Appointment creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?appointmentError=system");
  }

  redirect("/customer?appointmentCreated=1");
}

const cancelCustomerAppointmentSchema = z.object({
  appointmentId: z.string().cuid(),
});

export async function cancelCustomerAppointmentAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.CUSTOMER_PORTAL,
    "clinic",
  );
  const parsed = cancelCustomerAppointmentSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
  });
  if (!parsed.success) {
    redirect("/customer?appointmentError=appointment-invalid");
  }

  let profile;
  try {
    profile = await prisma.customerProfile.findUnique({
      where: { userId: session.userId },
      select: { id: true },
    });
  } catch (error) {
    console.error("Customer profile lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?appointmentError=system");
  }
  if (!profile) redirect("/customer?appointmentError=profile");

  let appointment;
  try {
    appointment = await prisma.appointment.findUnique({
      where: { id: parsed.data.appointmentId },
      select: {
        customerProfileId: true,
        status: true,
        scheduledAt: true,
      },
    });
  } catch (error) {
    console.error("Customer appointment lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?appointmentError=system");
  }
  if (!appointment) redirect("/customer?appointmentError=not-found");
  if (appointment.customerProfileId !== profile.id) {
    redirect("/customer?appointmentError=forbidden");
  }
  if (
    !canCustomerCancelAppointment(appointment.status, appointment.scheduledAt)
  ) {
    redirect("/customer?appointmentError=transition");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.appointment.updateMany({
        where: {
          id: parsed.data.appointmentId,
          status: appointment.status,
        },
        data: { status: "CANCELLED" },
      });
      if (updated.count !== 1) {
        throw new Error("APPOINTMENT_STATUS_CONFLICT");
      }
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "APPOINTMENT_CANCELLED_BY_CUSTOMER",
          metadata: { appointmentId: parsed.data.appointmentId },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "APPOINTMENT_STATUS_CONFLICT"
    ) {
      redirect("/customer?appointmentError=transition");
    }
    console.error("Customer appointment cancellation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?appointmentError=system");
  }

  redirect("/customer?appointmentCancelled=1");
}

export async function updateAppointmentStatusAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.APPOINTMENTS_MANAGE,
    "clinic",
  );

  const parsed = statusSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
    status: formData.get("status"),
  });
  if (!parsed.success) redirect("/staff?appointmentError=invalid");

  let appointment;
  try {
    appointment = await prisma.appointment.findUnique({
      where: { id: parsed.data.appointmentId },
      select: { status: true, veterinarianProfileId: true },
    });
  } catch (error) {
    console.error("Appointment lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?appointmentError=system");
  }

  if (!appointment) redirect("/staff?appointmentError=not-found");
  if (!canStaffManageAppointment(session, appointment)) {
    redirect("/staff?appointmentError=forbidden");
  }
  if (!canTransitionAppointment(appointment.status, parsed.data.status)) {
    redirect("/staff?appointmentError=transition");
  }

  try {
    const updated = await prisma.appointment.updateMany({
      where: {
        id: parsed.data.appointmentId,
        status: appointment.status,
      },
      data: { status: parsed.data.status },
    });
    if (updated.count !== 1) {
      throw new Error("APPOINTMENT_STATUS_CONFLICT");
    }
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "APPOINTMENT_STATUS_CHANGED",
        metadata: {
          appointmentId: parsed.data.appointmentId,
          status: parsed.data.status,
        },
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "APPOINTMENT_STATUS_CONFLICT"
    ) {
      redirect("/staff?appointmentError=transition");
    }
    console.error("Appointment status update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?appointmentError=system");
  }

  redirect("/staff?appointmentUpdated=1");
}

const assignSchema = z.object({
  appointmentId: z.string().cuid(),
  veterinarianProfileId: z.string().cuid(),
});

const unassignSchema = z.object({
  appointmentId: z.string().cuid(),
});

const rescheduleSchema = z.object({
  appointmentId: z.string().cuid(),
  scheduledAt: z.coerce.date(),
});

export async function assignAppointmentDoctorAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.APPOINTMENTS_MANAGE,
    "clinic",
  );
  const parsed = assignSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
    veterinarianProfileId: formData.get("veterinarianProfileId"),
  });
  if (!parsed.success) redirect("/staff?appointmentError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.findUnique({
        where: { id: parsed.data.appointmentId },
        include: { services: { include: { service: true } } },
      });
      if (!appointment) throw new Error("APPOINTMENT_NOT_FOUND");
      if (
        appointment.status !== "REQUESTED" &&
        appointment.status !== "CONFIRMED"
      ) {
        throw new Error("APPOINTMENT_NOT_ASSIGNABLE");
      }
      const vet = await tx.veterinarianProfile.findUnique({
        where: { id: parsed.data.veterinarianProfileId },
        select: { id: true, active: true },
      });
      if (vet) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${vet.id}))`;
      }
      if (!vet || !vet.active) throw new Error("VETERINARIAN_NOT_FOUND");
      const start = appointment.scheduledAt;
      const end = new Date(
        start.getTime() + appointmentDurationMinutes(appointment) * 60_000,
      );
      const conflict = await findDoctorConflictWithTx(
        tx,
        vet.id,
        start,
        end,
        appointment.id,
      );
      if (conflict) throw new Error("DOCTOR_CONFLICT");
      await tx.appointment.update({
        where: { id: appointment.id },
        data: { veterinarianProfileId: vet.id },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "APPOINTMENT_DOCTOR_ASSIGNED",
          metadata: {
            appointmentId: appointment.id,
            veterinarianProfileId: vet.id,
          },
        },
      });
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "DOCTOR_CONFLICT") {
        redirect("/staff?appointmentError=conflict");
      }
      if (
        error.message === "APPOINTMENT_NOT_ASSIGNABLE" ||
        error.message === "APPOINTMENT_NOT_FOUND" ||
        error.message === "VETERINARIAN_NOT_FOUND"
      ) {
        redirect("/staff?appointmentError=invalid");
      }
    }
    console.error("Appointment doctor assignment failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?appointmentError=system");
  }
  redirect("/staff?appointmentAssigned=1");
}

export async function unassignAppointmentDoctorAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.APPOINTMENTS_MANAGE,
    "clinic",
  );
  const parsed = unassignSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
  });
  if (!parsed.success) redirect("/staff?appointmentError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.findUnique({
        where: { id: parsed.data.appointmentId },
        select: { id: true, status: true, veterinarianProfileId: true },
      });
      if (!appointment || !appointment.veterinarianProfileId) {
        throw new Error("APPOINTMENT_NOT_ASSIGNABLE");
      }
      if (
        appointment.status !== "REQUESTED" &&
        appointment.status !== "CONFIRMED"
      ) {
        throw new Error("APPOINTMENT_NOT_ASSIGNABLE");
      }
      await tx.appointment.update({
        where: { id: appointment.id },
        data: { veterinarianProfileId: null },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "APPOINTMENT_DOCTOR_UNASSIGNED",
          metadata: { appointmentId: appointment.id },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "APPOINTMENT_NOT_ASSIGNABLE"
    ) {
      redirect("/staff?appointmentError=invalid");
    }
    console.error("Appointment unassign failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?appointmentError=system");
  }
  redirect("/staff?appointmentUnassigned=1");
}

export async function rescheduleAppointmentAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.APPOINTMENTS_MANAGE,
    "clinic",
  );
  const parsed = rescheduleSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
    scheduledAt: formData.get("scheduledAt"),
  });
  if (!parsed.success) redirect("/staff?appointmentError=invalid");
  if (parsed.data.scheduledAt.getTime() <= Date.now()) {
    redirect("/staff?appointmentError=invalid");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.findUnique({
        where: { id: parsed.data.appointmentId },
        include: { services: { include: { service: true } } },
      });
      if (!appointment) throw new Error("APPOINTMENT_NOT_FOUND");
      if (!canRescheduleAppointment(appointment.status)) {
        throw new Error("APPOINTMENT_NOT_RESCHEDULABLE");
      }
      const start = parsed.data.scheduledAt;
      const end = new Date(
        start.getTime() + appointmentDurationMinutes(appointment) * 60_000,
      );
      if (appointment.veterinarianProfileId) {
        const conflict = await findDoctorConflictWithTx(
          tx,
          appointment.veterinarianProfileId,
          start,
          end,
          appointment.id,
        );
        if (conflict) throw new Error("DOCTOR_CONFLICT");
      }
      const updated = await tx.appointment.updateMany({
        where: {
          id: appointment.id,
          status: appointment.status,
        },
        data: { scheduledAt: start },
      });
      if (updated.count !== 1) {
        throw new Error("APPOINTMENT_STATUS_CONFLICT");
      }
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "APPOINTMENT_RESCHEDULED",
          metadata: { appointmentId: appointment.id },
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DOCTOR_CONFLICT") {
      redirect("/staff?appointmentError=conflict");
    }
    if (error instanceof Error && error.message === "APPOINTMENT_NOT_FOUND") {
      redirect("/staff?appointmentError=not-found");
    }
    if (
      error instanceof Error &&
      (error.message === "APPOINTMENT_NOT_RESCHEDULABLE" ||
        error.message === "APPOINTMENT_STATUS_CONFLICT")
    ) {
      redirect("/staff?appointmentError=reschedule");
    }
    console.error("Appointment reschedule failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?appointmentError=system");
  }
  redirect("/staff?appointmentRescheduled=1");
}
