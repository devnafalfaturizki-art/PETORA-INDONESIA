"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/current-session";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
});
const supplierSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().max(254).optional(),
  address: z.string().trim().max(300).optional(),
});
const productSchema = z.object({
  categoryId: z.string().cuid(),
  sku: z.string().trim().min(1).max(100),
  barcode: z.string().trim().max(100).optional(),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  purchasePrice: z.coerce.number().nonnegative(),
  salePrice: z.coerce.number().positive(),
  stockQuantity: z.coerce.number().int().nonnegative(),
  minimumStock: z.coerce.number().int().nonnegative(),
});
const stockInSchema = z.object({
  productId: z.string().cuid(),
  quantity: z.coerce.number().int().positive(),
  notes: z.string().trim().max(500).optional(),
});

async function requireInventoryRole() {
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

export async function createCategoryAction(formData: FormData) {
  const session = await requireInventoryRole();
  const parsed = categorySchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) redirect("/admin?inventoryError=invalid");

  try {
    await prisma.productCategory.create({ data: { name: parsed.data.name } });
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "PRODUCT_CATEGORY_CREATED",
        metadata: { name: parsed.data.name },
      },
    });
  } catch (error) {
    console.error("Category creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?inventoryError=system");
  }
  redirect("/admin?inventoryCreated=1");
}

export async function createSupplierAction(formData: FormData) {
  const session = await requireInventoryRole();
  const parsed = supplierSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    address: formData.get("address") || undefined,
  });
  if (!parsed.success) redirect("/admin?inventoryError=invalid");

  try {
    await prisma.supplier.create({ data: parsed.data });
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "SUPPLIER_CREATED",
        metadata: { name: parsed.data.name },
      },
    });
  } catch (error) {
    console.error("Supplier creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?inventoryError=system");
  }
  redirect("/admin?inventoryCreated=1");
}

export async function createProductAction(formData: FormData) {
  const session = await requireInventoryRole();
  const parsed = productSchema.safeParse({
    categoryId: formData.get("categoryId"),
    sku: formData.get("sku"),
    barcode: formData.get("barcode") || undefined,
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    purchasePrice: formData.get("purchasePrice"),
    salePrice: formData.get("salePrice"),
    stockQuantity: formData.get("stockQuantity") || 0,
    minimumStock: formData.get("minimumStock") || 0,
  });
  if (!parsed.success) redirect("/admin?inventoryError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          categoryId: parsed.data.categoryId,
          sku: parsed.data.sku,
          barcode: parsed.data.barcode,
          name: parsed.data.name,
          description: parsed.data.description,
          purchasePrice: parsed.data.purchasePrice,
          salePrice: parsed.data.salePrice,
          stockQuantity: parsed.data.stockQuantity,
          minimumStock: parsed.data.minimumStock,
        },
      });
      if (parsed.data.stockQuantity > 0) {
        await tx.inventoryMovement.create({
          data: {
            productId: product.id,
            createdById: session.userId,
            type: "STOCK_IN",
            quantityChange: parsed.data.stockQuantity,
            reference: "INITIAL_STOCK",
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "PRODUCT_CREATED",
          metadata: { productId: product.id },
        },
      });
    });
  } catch (error) {
    console.error("Product creation failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?inventoryError=system");
  }
  redirect("/admin?inventoryCreated=1");
}

export async function stockInAction(formData: FormData) {
  const session = await requireInventoryRole();
  const parsed = stockInSchema.safeParse({
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) redirect("/admin?inventoryError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: parsed.data.productId },
        data: { stockQuantity: { increment: parsed.data.quantity } },
      });
      await tx.inventoryMovement.create({
        data: {
          productId: parsed.data.productId,
          createdById: session.userId,
          type: "STOCK_IN",
          quantityChange: parsed.data.quantity,
          notes: parsed.data.notes,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "STOCK_IN",
          metadata: {
            productId: parsed.data.productId,
            quantity: parsed.data.quantity,
          },
        },
      });
    });
  } catch (error) {
    console.error("Stock in failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?inventoryError=system");
  }
  redirect("/admin?inventoryCreated=1");
}
