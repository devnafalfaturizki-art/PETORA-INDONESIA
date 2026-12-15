"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermissionForModule } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";

const medicalRecordSchema = z
  .object({
    appointmentId: z.string().cuid(),
    chiefComplaint: z.string().trim().min(1).max(1000),
    examination: z.string().trim().max(2000).optional(),
    notes: z.string().trim().max(2000).optional(),
    weightKg: z.coerce.number().positive().max(1000).optional(),
    temperatureC: z.coerce.number().min(20).max(50).optional(),
    heartRate: z.coerce.number().int().positive().max(500).optional(),
    respiratoryRate: z.coerce.number().int().positive().max(300).optional(),
    diagnosis: z.string().trim().min(1).max(1000),
    treatment: z.string().trim().min(1).max(1000),
    medication: z.string().trim().max(100).optional(),
    dosage: z.string().trim().max(100).optional(),
    instructions: z.string().trim().max(500).optional(),
    publishToCustomer: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.medication && (!data.dosage || !data.instructions)) {
      ctx.addIssue({
        code: "custom",
        message: "Dosage and instructions are required for medication",
        path: ["dosage"],
      });
    }
  });

export async function createMedicalRecordAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.CLINICAL_MANAGE,
    "clinic",
  );

  const parsed = medicalRecordSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
    chiefComplaint: formData.get("chiefComplaint"),
    examination: formData.get("examination") || undefined,
    notes: formData.get("notes") || undefined,
    weightKg: formData.get("weightKg") || undefined,
    temperatureC: formData.get("temperatureC") || undefined,
    heartRate: formData.get("heartRate") || undefined,
    respiratoryRate: formData.get("respiratoryRate") || undefined,
    diagnosis: formData.get("diagnosis"),
    treatment: formData.get("treatment"),
    medication: formData.get("medication") || undefined,
    dosage: formData.get("dosage") || undefined,
    instructions: formData.get("instructions") || undefined,
    publishToCustomer: formData.get("publishToCustomer") === "on",
  });
  if (!parsed.success) redirect("/staff?recordError=invalid");

  const veterinarian = await prisma.veterinarianProfile.findUnique({
    where: { userId: session.userId },
    select: { id: true, active: true },
  });
  if (!veterinarian?.active) redirect("/staff?recordError=veterinarian");

  let appointment;
  try {
    appointment = await prisma.appointment.findUnique({
      where: { id: parsed.data.appointmentId },
      select: {
        petId: true,
        status: true,
        veterinarianProfileId: true,
      },
    });
  } catch (error) {
    console.error("Appointment lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?recordError=system");
  }

  if (!appointment) redirect("/staff?recordError=appointment");
  if (appointment.veterinarianProfileId !== veterinarian.id) {
    redirect("/staff?recordError=forbidden");
  }
  if (
    appointment.status !== "CHECKED_IN" &&
    appointment.status !== "IN_PROGRESS"
  ) {
    redirect("/staff?recordError=status");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const record = await tx.medicalRecord.create({
        data: {
          appointmentId: parsed.data.appointmentId,
          petId: appointment.petId,
          veterinarianProfileId: veterinarian.id,
          recordedById: session.userId,
          chiefComplaint: parsed.data.chiefComplaint,
          examination: parsed.data.examination,
          notes: parsed.data.notes,
          visibleToCustomer: parsed.data.publishToCustomer,
          diagnoses: {
            create: {
              description: parsed.data.diagnosis,
              isPrimary: true,
            },
          },
          treatments: {
            create: { description: parsed.data.treatment },
          },
        },
      });

      const hasVitalSigns =
        parsed.data.weightKg !== undefined ||
        parsed.data.temperatureC !== undefined ||
        parsed.data.heartRate !== undefined ||
        parsed.data.respiratoryRate !== undefined;

      if (hasVitalSigns) {
        await tx.vitalSign.create({
          data: {
            medicalRecordId: record.id,
            weightKg: parsed.data.weightKg,
            temperatureC: parsed.data.temperatureC,
            heartRate: parsed.data.heartRate,
            respiratoryRate: parsed.data.respiratoryRate,
          },
        });
      }

      if (
        parsed.data.medication &&
        parsed.data.dosage &&
        parsed.data.instructions
      ) {
        await tx.prescription.create({
          data: {
            medicalRecordId: record.id,
            items: {
              create: {
                name: parsed.data.medication,
                dosage: parsed.data.dosage,
                instructions: parsed.data.instructions,
              },
            },
          },
        });
      }

      const completed = await tx.appointment.updateMany({
        where: {
          id: parsed.data.appointmentId,
          status: appointment.status,
        },
        data: { status: "COMPLETED" },
      });
      if (completed.count !== 1) {
        throw new Error("APPOINTMENT_STATUS_CONFLICT");
      }
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "MEDICAL_RECORD_CREATED",
          metadata: {
            appointmentId: parsed.data.appointmentId,
            medicalRecordId: record.id,
          },
        },
      });
    });
  } catch (error) {
    console.error("Medical record creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?recordError=system");
  }

  redirect("/staff?recordCreated=1");
}
