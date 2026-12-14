"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/current-session";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { validateUploadFile, getUploadExtension } from "@/lib/uploads";

function getStorageDir() {
  return process.env.STORAGE_DIR ?? "./storage";
}

export async function uploadPetAttachmentAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const file = formData.get("file");
  const petId = formData.get("petId");
  if (typeof petId !== "string") redirect("/login");

  const validation = validateUploadFile(
    file && typeof file === "object" ? (file as File) : null,
  );
  if (!validation.ok) redirect("/login");

  const pet = await prisma.pet.findFirst({
    where: { id: petId, active: true },
    include: { customerProfile: { include: { user: true } } },
  });
  if (!pet) redirect("/login");

  const ownsPet =
    pet.customerProfile.userId === session.userId ||
    hasPermission(session.permissions, PERMISSIONS.PETS_MANAGE);
  if (!ownsPet) redirect("/login");

  try {
    const storageDir = getStorageDir();
    await mkdir(storageDir, { recursive: true });
    const extension = getUploadExtension(validation.mimeType);
    const storageKey = `uploads/${randomUUID()}.${extension}`;
    const filePath = path.join(storageDir, storageKey);
    await writeFile(filePath, Buffer.from(await (file as File).arrayBuffer()));

    const attachment = await prisma.petAttachment.create({
      data: {
        petId: pet.id,
        createdById: session.userId,
        kind: validation.mimeType,
        storageKey,
        mimeType: validation.mimeType,
        sizeBytes: validation.sizeBytes,
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "PET_ATTACHMENT_UPLOADED",
        metadata: { attachmentId: attachment.id, petId: pet.id },
      },
    });
  } catch (error) {
    console.error("Pet attachment upload failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/login");
  }
  redirect("/login");
}

export async function deletePetAttachmentAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  const id = formData.get("id");
  if (typeof id !== "string") redirect("/login");

  const attachment = await prisma.petAttachment.findUnique({
    where: { id },
    include: { pet: { include: { customerProfile: { include: { user: true } } } } },
  });
  if (!attachment) redirect("/login");

  const ownsPet =
    attachment.pet.customerProfile.userId === session.userId ||
    hasPermission(session.permissions, PERMISSIONS.PETS_MANAGE);
  if (!ownsPet) redirect("/login");

  try {
    const filePath = path.join(getStorageDir(), attachment.storageKey);
    const { unlink } = await import("node:fs/promises");
    await unlink(filePath).catch(() => undefined);
    await prisma.petAttachment.delete({ where: { id } });
  } catch (error) {
    console.error("Pet attachment delete failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/login");
  }
  redirect("/login");
}
