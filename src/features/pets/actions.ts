"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";
import { assertPetOwnership } from "@/features/pets/ownership";

const petSchema = z.object({
  name: z.string().trim().min(1).max(100),
  species: z.string().trim().min(1).max(60),
  breed: z.string().trim().max(100).optional(),
  sex: z.enum(["MALE", "FEMALE", "UNKNOWN"]),
  birthDate: z.string().date().optional(),
  weightKg: z.coerce.number().positive().max(1000).optional(),
  color: z.string().trim().max(80).optional(),
  microchipId: z.string().trim().max(100).optional(),
  allergies: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(1000).optional(),
});

function parsePetForm(formData: FormData) {
  return petSchema.safeParse({
    name: formData.get("name"),
    species: formData.get("species"),
    breed: formData.get("breed") || undefined,
    sex: formData.get("sex") || "UNKNOWN",
    birthDate: formData.get("birthDate") || undefined,
    weightKg: formData.get("weightKg") || undefined,
    color: formData.get("color") || undefined,
    microchipId: formData.get("microchipId") || undefined,
    allergies: formData.get("allergies") || undefined,
    notes: formData.get("notes") || undefined,
  });
}

async function getCustomerProfileId(userId: string) {
  const profile = await prisma.customerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  return profile?.id ?? null;
}

export async function createPetAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "CUSTOMER") redirect("/login?error=forbidden");

  const parsed = parsePetForm(formData);
  if (!parsed.success) redirect("/customer?petError=invalid");

  let profileId;
  try {
    profileId = await getCustomerProfileId(session.userId);
  } catch (error) {
    console.error("Customer profile lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=system");
  }
  if (!profileId) redirect("/customer?petError=profile");

  try {
    await prisma.pet.create({
      data: {
        customerProfileId: profileId,
        name: parsed.data.name,
        species: parsed.data.species,
        breed: parsed.data.breed,
        sex: parsed.data.sex,
        birthDate: parsed.data.birthDate
          ? new Date(parsed.data.birthDate)
          : null,
        weightKg: parsed.data.weightKg,
        color: parsed.data.color,
        microchipId: parsed.data.microchipId,
        allergies: parsed.data.allergies,
        notes: parsed.data.notes,
      },
    });
  } catch (error) {
    console.error("Pet creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=forbidden");
  }

  redirect("/customer?petCreated=1");
}

export async function updatePetAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "CUSTOMER") redirect("/login?error=forbidden");

  const petId = formData.get("petId");
  if (typeof petId !== "string" || !petId) {
    redirect("/customer?petError=invalid");
  }

  const parsed = parsePetForm(formData);
  if (!parsed.success) redirect("/customer?petError=invalid");

  let profileId;
  try {
    profileId = await getCustomerProfileId(session.userId);
  } catch (error) {
    console.error("Customer profile lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=system");
  }
  if (!profileId) redirect("/customer?petError=profile");

  let pet;
  try {
    pet = await prisma.pet.findUnique({
      where: { id: petId },
      select: { customerProfileId: true },
    });
  } catch (error) {
    console.error("Pet lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=system");
  }

  if (!pet) redirect("/customer?petError=not-found");

  try {
    assertPetOwnership(pet.customerProfileId, profileId);
  } catch (error) {
    console.error("Pet ownership check failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=system");
  }

  try {
    await prisma.pet.update({
      where: { id: petId },
      data: {
        name: parsed.data.name,
        species: parsed.data.species,
        breed: parsed.data.breed,
        sex: parsed.data.sex,
        birthDate: parsed.data.birthDate
          ? new Date(parsed.data.birthDate)
          : null,
        weightKg: parsed.data.weightKg,
        color: parsed.data.color,
        microchipId: parsed.data.microchipId,
        allergies: parsed.data.allergies,
        notes: parsed.data.notes,
      },
    });
  } catch (error) {
    console.error("Pet update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=system");
  }

  redirect("/customer?petUpdated=1");
}

export async function deactivatePetAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "CUSTOMER") redirect("/login?error=forbidden");

  const petId = formData.get("petId");
  if (typeof petId !== "string" || !petId) {
    redirect("/customer?petError=invalid");
  }

  let profileId;
  try {
    profileId = await getCustomerProfileId(session.userId);
  } catch (error) {
    console.error("Customer profile lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=system");
  }
  if (!profileId) redirect("/customer?petError=profile");

  let pet;
  try {
    pet = await prisma.pet.findUnique({
      where: { id: petId },
      select: { customerProfileId: true },
    });
  } catch (error) {
    console.error("Pet lookup failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=system");
  }

  if (!pet) redirect("/customer?petError=not-found");

  try {
    assertPetOwnership(pet.customerProfileId, profileId);
  } catch (error) {
    console.error("Pet ownership check failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=forbidden");
  }

  try {
    await prisma.pet.update({
      where: { id: petId },
      data: { active: false },
    });
  } catch (error) {
    console.error("Pet deactivation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?petError=forbidden");
  }

  redirect("/customer?petDeactivated=1");
}
