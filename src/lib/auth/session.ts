import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";
import { getEnv } from "../env";

const sessionSchema = z.object({
  sub: z.string().min(1),
  role: z.string().min(1),
  permissions: z.array(z.string()).default([]),
});

export type SessionRole = z.infer<typeof sessionSchema>["role"];

function getSecret() {
  return new TextEncoder().encode(getEnv().SESSION_SECRET);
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
