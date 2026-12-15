import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentSession } from "@/lib/auth/current-session";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const attachment = await prisma.petAttachment.findUnique({
    where: { id },
    include: {
      pet: { include: { customerProfile: { include: { user: true } } } },
    },
  });
  if (!attachment) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const ownsPet =
    attachment.pet.customerProfile.userId === session.userId ||
    hasPermission(session.permissions, PERMISSIONS.PETS_MANAGE);
  if (!ownsPet) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  const storageDir = process.env.STORAGE_DIR ?? "./storage";
  const filePath = path.join(
    /* turbopackIgnore: true */
    storageDir,
    attachment.storageKey,
  );
  let content: Buffer;
  try {
    content = await readFile(
      /* turbopackIgnore: true */
      filePath,
    );
  } catch {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return new Response(new Uint8Array(content), {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `attachment; filename="pet-attachment-${attachment.id}"`,
    },
  });
}
