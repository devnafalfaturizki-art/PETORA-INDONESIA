"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";

const expenseSchema = z.object({
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(500),
  amount: z.coerce.number().positive().max(1000000000),
  occurredAt: z.coerce.date(),
});

export async function createExpenseAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "OWNER" && session.role !== "ADMIN") {
    redirect("/login?error=forbidden");
  }

  const parsed = expenseSchema.safeParse({
    category: formData.get("category"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    occurredAt: formData.get("occurredAt"),
  });
  if (!parsed.success) redirect("/admin/reports?expenseError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const expense = await tx.expense.create({
        data: {
          createdById: session.userId,
          category: parsed.data.category,
          description: parsed.data.description,
          amount: parsed.data.amount,
          occurredAt: parsed.data.occurredAt,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "EXPENSE_CREATED",
          metadata: { expenseId: expense.id },
        },
      });
    });
  } catch (error) {
    console.error("Expense creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin/reports?expenseError=system");
  }

  redirect("/admin/reports?expenseCreated=1");
}
