"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { getCurrentSession } from "@/lib/auth/current-session";

const customerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
});

export async function createCustomerAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "OWNER" && session.role !== "ADMIN") {
    redirect("/login?error=forbidden");
  }

  const parsed = customerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    phone: formData.get("phone") || undefined,
    address: formData.get("address") || undefined,
  });

  if (!parsed.success) redirect("/admin?customerError=invalid");

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.$transaction(async (tx) => {
      const customerRole = await tx.role.upsert({
        where: { name: "CUSTOMER" },
        create: { name: "CUSTOMER" },
        update: {},
      });

      const user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          passwordHash,
          roles: {
            create: { roleId: customerRole.id },
          },
        },
      });

      await tx.customerProfile.create({
        data: {
          userId: user.id,
          phone: parsed.data.phone,
          address: parsed.data.address,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "CUSTOMER_CREATED",
          metadata: { customerUserId: user.id },
        },
      });
    });
  } catch (error) {
    console.error("Customer creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?customerError=system");
  }

  redirect("/admin?customerCreated=1");
}
