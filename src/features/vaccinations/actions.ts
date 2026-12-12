"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";

const vaccineSchema = z.object({
  name: z.string().trim().min(2).max(100),
  manufacturer: z.string().trim().max(100).optional(),
});

const vaccinationRecordSchema = z
  .object({
    petId: z.string().cuid(),
    vaccineId: z.string().cuid(),
    administeredAt: z.coerce.date(),
    batchNumber: z.string().trim().max(100).optional(),
    nextDueAt: z.coerce.date().optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) =>
      !data.nextDueAt ||
      data.nextDueAt.getTime() > data.administeredAt.getTime(),
    {
      message: "Next due date must be after administered date",
      path: ["nextDueAt"],
    },
  );

export async function createVaccineAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "OWNER" && session.role !== "ADMIN") {
    redirect("/login?error=forbidden");
  }

  const parsed = vaccineSchema.safeParse({
    name: formData.get("name"),
    manufacturer: formData.get("manufacturer") || undefined,
  });
  if (!parsed.success) redirect("/admin?vaccineError=invalid");

  try {
    await prisma.vaccine.create({
      data: {
        name: parsed.data.name,
        manufacturer: parsed.data.manufacturer,
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "VACCINE_CREATED",
        metadata: { name: parsed.data.name },
      },
    });
  } catch (error) {
    console.error("Vaccine creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?vaccineError=system");
  }

  redirect("/admin?vaccineCreated=1");
}

export async function createVaccinationRecordAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "VETERINARIAN") {
    redirect("/login?error=forbidden");
  }

  const parsed = vaccinationRecordSchema.safeParse({
    petId: formData.get("petId"),
    vaccineId: formData.get("vaccineId"),
    administeredAt: formData.get("administeredAt"),
    batchNumber: formData.get("batchNumber") || undefined,
    nextDueAt: formData.get("nextDueAt") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) redirect("/staff?vaccinationError=invalid");

  const veterinarian = await prisma.veterinarianProfile.findUnique({
    where: { userId: session.userId },
    select: { id: true, active: true },
  });
  if (!veterinarian?.active) {
    redirect("/staff?vaccinationError=veterinarian");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const record = await tx.vaccinationRecord.create({
        data: {
          petId: parsed.data.petId,
          vaccineId: parsed.data.vaccineId,
          veterinarianProfileId: veterinarian.id,
          recordedById: session.userId,
          administeredAt: parsed.data.administeredAt,
          batchNumber: parsed.data.batchNumber,
          nextDueAt: parsed.data.nextDueAt,
          notes: parsed.data.notes,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "VACCINATION_RECORDED",
          metadata: { vaccinationRecordId: record.id },
        },
      });
    });
  } catch (error) {
    console.error("Vaccination record creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/staff?vaccinationError=system");
  }

  redirect("/staff?vaccinationCreated=1");
}
