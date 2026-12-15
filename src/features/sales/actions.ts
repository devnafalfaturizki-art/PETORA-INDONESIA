"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermissionForModule } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import {
  cancelSaleTransaction,
  confirmPaymentTransaction,
  createSaleTransaction,
  refundSaleTransaction,
  releaseExpiredReservations,
  type SessionActor,
} from "@/features/sales/transaction";
import { parseSaleForm, SaleFormError } from "@/features/sales/transaction";

type SalesRole = "OWNER" | "ADMIN" | "PETSHOP_STAFF";

const refundSchema = z.object({
  saleId: z.string().cuid(),
});

function getSalesRedirect(sessionRole: SalesRole) {
  return sessionRole === "PETSHOP_STAFF" ? "/staff" : "/admin";
}

async function requireSalesRole() {
  const session = await requirePermissionForModule(
    PERMISSIONS.SALES_MANAGE,
    "petshop",
  );
  switch (session.role) {
    case "OWNER":
    case "ADMIN":
    case "PETSHOP_STAFF":
      return { userId: session.userId, role: session.role };
    default:
      redirect("/login?error=forbidden");
  }
}

export async function createSaleAction(formData: FormData) {
  const session = await requireSalesRole();
  let parsed;
  try {
    parsed = parseSaleForm(formData);
  } catch (error) {
    if (error instanceof SaleFormError) {
      redirect(`${getSalesRedirect(session.role)}?saleError=invalid`);
    }
    throw error;
  }
  if (parsed.idempotencyKey) {
    const existing = await prisma.payment.findUnique({
      where: { idempotencyKey: parsed.idempotencyKey },
    });
    if (existing) {
      redirect(`${getSalesRedirect(session.role)}?saleCreated=1`);
    }
  }
  try {
    await prisma.$transaction(async (tx) => {
      const actor: SessionActor = {
        userId: session.userId,
        role: session.role,
      };
      await createSaleTransaction(tx, actor, formData);
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INSUFFICIENT_STOCK") {
        redirect(`${getSalesRedirect(session.role)}?saleError=stock`);
      }
      if (error.message === "INVALID_AMOUNT") {
        redirect(`${getSalesRedirect(session.role)}?saleError=invalid`);
      }
    }
    console.error("Sale creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect(`${getSalesRedirect(session.role)}?saleError=system`);
  }
  redirect(`${getSalesRedirect(session.role)}?saleCreated=1`);
}

export async function confirmPaymentAction(formData: FormData) {
  const session = await requireSalesRole();
  const idempotencyKey = formData.get("idempotencyKey");
  if (typeof idempotencyKey !== "string" || idempotencyKey === "") {
    redirect(`${getSalesRedirect(session.role)}?saleError=invalid`);
  }
  try {
    await prisma.$transaction(async (tx) => {
      const actor: SessionActor = {
        userId: session.userId,
        role: session.role,
      };
      await confirmPaymentTransaction(tx, actor, idempotencyKey);
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PAYMENT_NOT_PENDING") {
      redirect(`${getSalesRedirect(session.role)}?saleError=invalid`);
    }
    console.error("Payment confirmation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect(`${getSalesRedirect(session.role)}?saleError=system`);
  }
  redirect(`${getSalesRedirect(session.role)}?paymentConfirmed=1`);
}

export async function refundSaleAction(formData: FormData) {
  const session = await requireSalesRole();
  const parsed = refundSchema.safeParse({ saleId: formData.get("saleId") });
  if (!parsed.success) {
    redirect(`${getSalesRedirect(session.role)}?saleError=invalid`);
  }
  try {
    await prisma.$transaction(async (tx) => {
      const actor: SessionActor = {
        userId: session.userId,
        role: session.role,
      };
      await refundSaleTransaction(tx, actor, parsed.data.saleId);
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SALE_NOT_REFUNDABLE") {
      redirect(`${getSalesRedirect(session.role)}?saleError=invalid`);
    }
    console.error("Sale refund failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect(`${getSalesRedirect(session.role)}?saleError=system`);
  }
  redirect(`${getSalesRedirect(session.role)}?saleRefunded=1`);
}

export async function cancelSaleAction(formData: FormData) {
  const session = await requireSalesRole();
  const parsed = refundSchema.safeParse({ saleId: formData.get("saleId") });
  if (!parsed.success) {
    redirect(`${getSalesRedirect(session.role)}?saleError=invalid`);
  }
  try {
    await prisma.$transaction(async (tx) => {
      const actor: SessionActor = {
        userId: session.userId,
        role: session.role,
      };
      await cancelSaleTransaction(tx, actor, parsed.data.saleId);
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SALE_NOT_CANCELLABLE") {
      redirect(`${getSalesRedirect(session.role)}?saleError=invalid`);
    }
    console.error("Sale cancellation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect(`${getSalesRedirect(session.role)}?saleError=system`);
  }
  redirect(`${getSalesRedirect(session.role)}?saleCancelled=1`);
}

export async function releaseExpiredReservationsAction() {
  await requirePermissionForModule(PERMISSIONS.SALES_MANAGE, "petshop");
  try {
    await prisma.$transaction(async (tx) => {
      await releaseExpiredReservations(tx);
    });
  } catch (error) {
    console.error("Reservation release failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
  }
  redirect("/admin?reservationsReleased=1");
}

export async function createCustomerOrderAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.CUSTOMER_PORTAL,
    "petshop",
  );
  const customer = await prisma.customerProfile.findUnique({
    where: { userId: session.userId },
    select: { id: true },
  });
  try {
    await prisma.$transaction(async (tx) => {
      const actor: SessionActor = { userId: session.userId, role: "CUSTOMER" };
      await createSaleTransaction(tx, actor, formData, customer?.id);
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") {
      redirect("/customer?orderError=stock");
    }
    if (error instanceof SaleFormError) {
      redirect("/customer?orderError=invalid");
    }
    console.error("Customer order failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?orderError=system");
  }
  redirect("/customer?orderCreated=1");
}
