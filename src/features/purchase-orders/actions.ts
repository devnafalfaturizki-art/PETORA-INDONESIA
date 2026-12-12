"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";

const createSchema = z.object({
  supplierId: z.string().cuid(),
  productId: z.string().cuid(),
  quantity: z.coerce.number().int().positive(),
  unitCost: z.coerce.number().positive(),
});

const receiveSchema = z.object({ purchaseOrderId: z.string().cuid() });

async function requireAdmin() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "OWNER" && session.role !== "ADMIN") {
    redirect("/login?error=forbidden");
  }
  return session;
}

export async function createPurchaseOrderAction(formData: FormData) {
  const session = await requireAdmin();
  const parsed = createSchema.safeParse({
    supplierId: formData.get("supplierId"),
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    unitCost: formData.get("unitCost"),
  });
  if (!parsed.success) redirect("/admin?purchaseOrderError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.purchaseOrder.create({
        data: {
          supplierId: parsed.data.supplierId,
          createdById: session.userId,
          status: "ORDERED",
          orderedAt: new Date(),
          items: {
            create: {
              productId: parsed.data.productId,
              quantity: parsed.data.quantity,
              unitCost: parsed.data.unitCost,
            },
          },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "PURCHASE_ORDER_CREATED",
          metadata: { purchaseOrderId: order.id },
        },
      });
    });
  } catch (error) {
    console.error("Purchase order creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?purchaseOrderError=system");
  }
  redirect("/admin?purchaseOrderCreated=1");
}

export async function receivePurchaseOrderAction(formData: FormData) {
  const session = await requireAdmin();
  const parsed = receiveSchema.safeParse({
    purchaseOrderId: formData.get("purchaseOrderId"),
  });
  if (!parsed.success) redirect("/admin?purchaseOrderError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.purchaseOrder.findUnique({
        where: { id: parsed.data.purchaseOrderId },
        include: { items: true },
      });
      if (!order || order.status !== "ORDERED") {
        throw new Error("PURCHASE_ORDER_NOT_RECEIVABLE");
      }
      const received = await tx.purchaseOrder.updateMany({
        where: { id: order.id, status: "ORDERED" },
        data: { status: "RECEIVED", receivedAt: new Date() },
      });
      if (received.count !== 1) {
        throw new Error("PURCHASE_ORDER_NOT_RECEIVABLE");
      }
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
        await tx.inventoryMovement.create({
          data: {
            productId: item.productId,
            createdById: session.userId,
            type: "STOCK_IN",
            quantityChange: item.quantity,
            reference: order.id,
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "PURCHASE_ORDER_RECEIVED",
          metadata: { purchaseOrderId: order.id },
        },
      });
    });
  } catch (error) {
    console.error("Purchase order receive failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?purchaseOrderError=system");
  }
  redirect("/admin?purchaseOrderReceived=1");
}
