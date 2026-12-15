"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermissionForModule } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";

const createSchema = z.object({
  supplierId: z.string().cuid(),
});

function parsePurchaseOrderForm(formData: FormData) {
  const productIds = formData
    .getAll("productId")
    .filter((v) => typeof v === "string");
  const quantityValues = formData
    .getAll("quantity")
    .filter((v) => typeof v === "string");
  const unitCostValues = formData
    .getAll("unitCost")
    .filter((v) => typeof v === "string");
  if (
    productIds.length === 0 ||
    productIds.length !== quantityValues.length ||
    productIds.length !== unitCostValues.length
  ) {
    throw new Error("INVALID_ITEMS");
  }
  const items: Array<{
    productId: string;
    quantity: number;
    unitCost: number;
  }> = [];
  for (let i = 0; i < productIds.length; i++) {
    const quantity = Number.parseInt(quantityValues[i] ?? "", 10);
    const unitCost = Number(unitCostValues[i] ?? "");
    if (
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(unitCost) ||
      unitCost <= 0
    ) {
      throw new Error("INVALID_ITEMS");
    }
    items.push({ productId: productIds[i], quantity, unitCost });
  }
  const supplierId = formData.get("supplierId");
  return {
    supplierId: typeof supplierId === "string" ? supplierId : "",
    items,
  };
}

export async function createPurchaseOrderAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
  const parsed = createSchema.safeParse({
    supplierId: formData.get("supplierId"),
  });
  if (!parsed.success) redirect("/admin?purchaseOrderError=invalid");
  let form;
  try {
    form = parsePurchaseOrderForm(formData);
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_ITEMS") {
      redirect("/admin?purchaseOrderError=invalid");
    }
    throw error;
  }
  if (form.supplierId !== parsed.data.supplierId) {
    redirect("/admin?purchaseOrderError=invalid");
  }

  try {
    await prisma.$transaction(async (tx) => {
      for (const item of form.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { id: true, active: true },
        });
        if (!product || !product.active) throw new Error("PRODUCT_NOT_FOUND");
      }
      const order = await tx.purchaseOrder.create({
        data: {
          supplierId: form.supplierId,
          createdById: session.userId,
          status: "ORDERED",
          orderedAt: new Date(),
          items: {
            create: form.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitCost: item.unitCost,
            })),
          },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "PURCHASE_ORDER_CREATED",
          metadata: { purchaseOrderId: order.id, itemCount: form.items.length },
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      redirect("/admin?purchaseOrderError=invalid");
    }
    console.error("Purchase order creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?purchaseOrderError=system");
  }
  redirect("/admin?purchaseOrderCreated=1");
}

const receiveSchema = z.object({ purchaseOrderId: z.string().cuid() });

export async function receivePurchaseOrderAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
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
      // Guard against double receiving: only rows still ORDERED are updated.
      const received = await tx.purchaseOrder.updateMany({
        where: { id: order.id, status: "ORDERED" },
        data: { status: "RECEIVED", receivedAt: new Date() },
      });
      if (received.count !== 1)
        throw new Error("PURCHASE_ORDER_NOT_RECEIVABLE");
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
    if (
      error instanceof Error &&
      error.message === "PURCHASE_ORDER_NOT_RECEIVABLE"
    ) {
      redirect("/admin?purchaseOrderError=invalid");
    }
    console.error("Purchase order receive failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?purchaseOrderError=system");
  }
  redirect("/admin?purchaseOrderReceived=1");
}
