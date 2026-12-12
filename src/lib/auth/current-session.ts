import { cookies } from "next/headers";
import type { RoleName } from "@prisma/client";
import { prisma } from "@/lib/db";
import { verifySessionToken } from "@/lib/auth/session";

export type CurrentSession = {
  userId: string;
  role: RoleName;
};

export async function getCurrentSession(): Promise<CurrentSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("petora_session")?.value;
  if (!token) return null;

  try {
    const session = await verifySessionToken(token);
    const user = await prisma.user.findUnique({
      where: { id: session.sub },
      include: { roles: { include: { role: true } } },
    });

    if (!user?.active) return null;
    const role = user.roles[0]?.role.name;
    if (!role) return null;

    return { userId: user.id, role };
  } catch (error) {
    console.error("Session verification failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    return null;
  }
}
