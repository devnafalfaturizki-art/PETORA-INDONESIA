import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { verifySessionToken, sessionTokenHash } from "@/lib/auth/session";

export type CurrentSession = {
  userId: string;
  role: string;
  permissions: string[];
  veterinarianProfileId?: string | null;
};

const rolePriority = [
  "OWNER",
  "ADMIN",
  "VETERINARIAN",
  "RECEPTIONIST",
  "PETSHOP_STAFF",
  "GROOMER",
  "CUSTOMER",
];

export async function getCurrentSession(): Promise<CurrentSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("petora_session")?.value;
  if (!token) return null;

  try {
    const session = await verifySessionToken(token);
    const sessionRecord = await prisma.session.findUnique({
      where: { tokenHash: sessionTokenHash(token) },
      select: { userId: true, revokedAt: true, expiresAt: true },
    });
    if (
      !sessionRecord ||
      sessionRecord.revokedAt ||
      sessionRecord.expiresAt.getTime() <= Date.now() ||
      sessionRecord.userId !== session.sub
    ) {
      return null;
    }
    const user = await prisma.user.findUnique({
      where: { id: session.sub },
      include: {
        veterinarianProfile: { select: { id: true } },
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user?.active) return null;
    const roles = user.roles
      .map((userRole) => userRole.role)
      .sort(
        (a, b) =>
          (rolePriority.indexOf(a.name) === -1
            ? Infinity
            : rolePriority.indexOf(a.name)) -
          (rolePriority.indexOf(b.name) === -1
            ? Infinity
            : rolePriority.indexOf(b.name)),
      );
    const role = roles[0]?.name;
    if (!role) return null;

    const permissions = [
      ...new Set(
        roles.flatMap((item) =>
          item.permissions.map(
            (rolePermission) => rolePermission.permission.code,
          ),
        ),
      ),
    ];

    return {
      userId: user.id,
      role,
      permissions,
      veterinarianProfileId: user.veterinarianProfile?.id ?? null,
    };
  } catch (error) {
    console.error("Session verification failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    return null;
  }
}
