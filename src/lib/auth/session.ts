import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";
import { getEnv } from "../env";

const sessionSchema = z.object({
  sub: z.string().min(1),
  role: z.enum([
    "OWNER",
    "ADMIN",
    "VETERINARIAN",
    "RECEPTIONIST",
    "PETSHOP_STAFF",
    "GROOMER",
    "CUSTOMER",
  ]),
});

export type SessionRole = z.infer<typeof sessionSchema>["role"];

function getSecret() {
  return new TextEncoder().encode(getEnv().SESSION_SECRET);
}

export async function createSessionToken(userId: string, role: SessionRole) {
  return new SignJWT({ role })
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

  return sessionSchema.parse({ sub: payload.sub, role: payload.role });
}
