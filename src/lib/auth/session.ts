import { createHash } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";
import { getEnv } from "../env";
import { prisma } from "@/lib/db";

const sessionSchema = z.object({
  sub: z.string().min(1),
  role: z.string().min(1),
  permissions: z.array(z.string()).default([]),
});

export type SessionRole = z.infer<typeof sessionSchema>["role"];

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function getSecret() {
  return new TextEncoder().encode(getEnv().SESSION_SECRET);
}

export function sessionTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSessionToken(
  userId: string,
  role: SessionRole,
  permissions: readonly string[],
) {
  return new SignJWT({ role, permissions })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getSecret());
}

export async function verifySessionToken(token: string) {
  const { payload } = await jwtVerify(token, getSecret(), {
    algorithms: ["HS256"],
  });

  return sessionSchema.parse({
    sub: payload.sub,
    role: payload.role,
    permissions: payload.permissions,
  });
}

export async function persistSessionToken(userId: string, token: string) {
  await prisma.session.create({
    data: {
      userId,
      tokenHash: sessionTokenHash(token),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
}

export async function revokeSessionByToken(token: string) {
  await prisma.session.updateMany({
    where: { tokenHash: sessionTokenHash(token) },
    data: { revokedAt: new Date() },
  });
}

export async function revokeSessionsForUser(userId: string) {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
