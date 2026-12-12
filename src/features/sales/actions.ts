"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";

const saleSchema = z.object({
  productId: z.string().cuid(),
  quantity: z.coerce.number().int().positive(),
  discount: z.coerce.number().nonnegative(),
  tax: z.coerce.number().nonnegative(),
  paymentMethod: z.enum(["CASH", "CARD", "TRANSFER", "QRIS", "OTHER"]),
});

const refundSchema = z.object({
  saleId: z.string().cuid(),
});

async function requireSalesRole() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (
    session.role !== "OWNER" &&
    session.role !== "ADMIN" &&
    session.role !== "PETSHOP_STAFF"
  ) {
    redirect("/login?error=forbidden");
  }
  return session;
}

export async function createSaleAction(formData: FormData) {
  const session = await requireSalesRole();
  const parsed = saleSchema.safeParse({
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    discount: formData.get("discount") || 0,
    tax: formData.get("tax") || 0,
    paymentMethod: formData.get("paymentMethod"),
  });
  if (!parsed.success) redirect("/admin?saleError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: parsed.data.productId },
        select: {
          id: true,
          salePrice: true,
          active: true,
          stockQuantity: true,
        },
      });
      if (!product?.active || product.stockQuantity < parsed.data.quantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      const decrement = await tx.product.updateMany({
        where: {
          id: product.id,
          active: true,
          stockQuantity: { gte: parsed.data.quantity },
        },
        data: { stockQuantity: { decrement: parsed.data.quantity } },
      });
      if (decrement.count !== 1) throw new Error("INSUFFICIENT_STOCK");

      const unitPrice = product.salePrice;
      const subtotal = unitPrice.mul(parsed.data.quantity);
      const discount = new Prisma.Decimal(parsed.data.discount);
      const tax = new Prisma.Decimal(parsed.data.tax);
      const total = subtotal.minus(discount).plus(tax);
      const reference = `SALE-${randomUUID()}`;

      const sale = await tx.sale.create({
        data: {
          reference,
          createdById: session.userId,
          subtotal,
          discount,
          tax,
          total,
        },
      });
      await tx.saleItem.create({
        data: {
          saleId: sale.id,
          productId: product.id,
          quantity: parsed.data.quantity,
          unitPrice,
          subtotal,
        },
      });
      await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          createdById: session.userId,
          type: "SALE",
          quantityChange: -parsed.data.quantity,
          reference: sale.reference,
        },
      });
      await tx.payment.create({
        data: {
          saleId: sale.id,
          method: parsed.data.paymentMethod,
          amount: total,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "SALE_CREATED",
          metadata: { saleId: sale.id, reference },
        },
      });
    });
  } catch (error) {
    console.error("Sale creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?saleError=system");
  }
  redirect("/admin?saleCreated=1");
}

export async function refundSaleAction(formData: FormData) {
  const session = await requireSalesRole();
  const parsed = refundSchema.safeParse({ saleId: formData.get("saleId") });
  if (!parsed.success) redirect("/admin?saleError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({
        where: { id: parsed.data.saleId },
        include: { items: true },
      });
      if (!sale || sale.status !== "COMPLETED") {
        throw new Error("SALE_NOT_REFUNDABLE");
      }

      await tx.sale.update({
        where: { id: sale.id },
        data: { status: "REFUNDED" },
      });
      for (const item of sale.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
        await tx.inventoryMovement.create({
          data: {
            productId: item.productId,
            createdById: session.userId,
            type: "RETURN",
            quantityChange: item.quantity,
            reference: sale.reference,
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "SALE_REFUNDED",
          metadata: { saleId: sale.id, reference: sale.reference },
        },
      });
    });
  } catch (error) {
    console.error("Sale refund failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?saleError=system");
  }
  redirect("/admin?saleRefunded=1");
}

export async function createCustomerOrderAction(formData: FormData) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "CUSTOMER") redirect("/login?error=forbidden");

  const parsed = saleSchema.safeParse({
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    discount: 0,
    tax: 0,
    paymentMethod: formData.get("paymentMethod"),
  });
  if (!parsed.success) redirect("/customer?orderError=invalid");

  const profile = await prisma.customerProfile.findUnique({
    where: { userId: session.userId },
    select: { id: true },
  });
  if (!profile) redirect("/customer?orderError=profile");

  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: parsed.data.productId },
        select: {
          id: true,
          salePrice: true,
          active: true,
          stockQuantity: true,
        },
      });
      if (!product?.active || product.stockQuantity < parsed.data.quantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      const decrement = await tx.product.updateMany({
        where: {
          id: product.id,
          active: true,
          stockQuantity: { gte: parsed.data.quantity },
        },
        data: { stockQuantity: { decrement: parsed.data.quantity } },
      });
      if (decrement.count !== 1) throw new Error("INSUFFICIENT_STOCK");

      const subtotal = product.salePrice.mul(parsed.data.quantity);
      const sale = await tx.sale.create({
        data: {
          reference: `ORDER-${randomUUID()}`,
          customerProfileId: profile.id,
          createdById: session.userId,
          subtotal,
          discount: 0,
          tax: 0,
          total: subtotal,
        },
      });
      await tx.saleItem.create({
        data: {
          saleId: sale.id,
          productId: product.id,
          quantity: parsed.data.quantity,
          unitPrice: product.salePrice,
          subtotal,
        },
      });
      await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          createdById: session.userId,
          type: "SALE",
          quantityChange: -parsed.data.quantity,
          reference: sale.reference,
        },
      });
      await tx.payment.create({
        data: {
          saleId: sale.id,
          method: parsed.data.paymentMethod,
          amount: subtotal,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "CUSTOMER_ORDER_CREATED",
          metadata: { saleId: sale.id, reference: sale.reference },
        },
      });
    });
  } catch (error) {
    console.error("Customer order failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/customer?orderError=system");
  }
  redirect("/customer?orderCreated=1");
}
