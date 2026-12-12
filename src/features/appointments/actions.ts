"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";
import { canTransitionAppointment } from "@/features/appointments/state";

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
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "CUSTOMER") redirect("/login?error=forbidden");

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

export async function updateAppointmentStatusAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "VETERINARIAN" && session.role !== "RECEPTIONIST") {
    redirect("/login?error=forbidden");
  }

  const parsed = statusSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
    status: formData.get("status"),
  });
  if (!parsed.success) redirect("/staff?appointmentError=invalid");

  let appointment;
  try {
    appointment = await prisma.appointment.findUnique({
      where: { id: parsed.data.appointmentId },
      select: { status: true },
    });
  } catch (error) {
    console.error("Appointment lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?appointmentError=system");
  }

  if (!appointment) redirect("/staff?appointmentError=not-found");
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
