"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermissionForModule } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";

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

export async function createCategoryAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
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
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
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
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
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
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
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

const stockAdjustmentSchema = z.object({
  productId: z.string().cuid(),
  quantity: z.coerce
    .number()
    .int()
    .refine((n) => n !== 0, { message: "quantity cannot be zero" }),
  reason: z.string().trim().min(1).max(500),
});

const productUpdateSchema = z.object({
  productId: z.string().cuid(),
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  salePrice: z.coerce.number().positive().optional(),
  purchasePrice: z.coerce.number().nonnegative().optional(),
  stockQuantity: z.coerce.number().int().nonnegative().optional(),
  minimumStock: z.coerce.number().int().nonnegative().optional(),
  categoryId: z.string().cuid().optional(),
  active: z.boolean().optional(),
});

export async function stockAdjustmentAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
  const parsed = stockAdjustmentSchema.safeParse({
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) redirect("/admin?inventoryError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: parsed.data.productId },
      });
      if (!product) throw new Error("PRODUCT_NOT_FOUND");
      const newQuantity = product.stockQuantity + parsed.data.quantity;
      if (newQuantity < 0) throw new Error("INVALID_STOCK");
      await tx.product.update({
        where: { id: product.id },
        data: { stockQuantity: newQuantity },
      });
      await tx.stockAdjustment.create({
        data: {
          productId: product.id,
          createdById: session.userId,
          quantity: parsed.data.quantity,
          reason: parsed.data.reason,
        },
      });
      await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          createdById: session.userId,
          type: "ADJUSTMENT",
          quantityChange: parsed.data.quantity,
          notes: parsed.data.reason,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "STOCK_ADJUSTMENT",
          metadata: { productId: product.id, quantity: parsed.data.quantity },
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STOCK") {
      redirect("/admin?inventoryError=invalid");
    }
    console.error("Stock adjustment failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?inventoryError=system");
  }
  redirect("/admin?inventoryCreated=1");
}

export async function updateProductAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
  const parsed = productUpdateSchema.safeParse({
    productId: formData.get("productId"),
    name: formData.get("name") || undefined,
    description: formData.get("description") || undefined,
    salePrice: formData.get("salePrice") || undefined,
    purchasePrice: formData.get("purchasePrice") || undefined,
    stockQuantity: formData.get("stockQuantity") || undefined,
    minimumStock: formData.get("minimumStock") || undefined,
    categoryId: formData.get("categoryId") || undefined,
    active:
      formData.get("active") === "true"
        ? true
        : formData.get("active") === "false"
          ? false
          : undefined,
  });
  if (!parsed.success) redirect("/admin?inventoryError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: parsed.data.productId },
      });
      if (!product) throw new Error("PRODUCT_NOT_FOUND");
      if (parsed.data.categoryId) {
        const category = await tx.productCategory.findUnique({
          where: { id: parsed.data.categoryId },
        });
        if (!category) throw new Error("CATEGORY_NOT_FOUND");
      }
      await tx.product.update({
        where: { id: product.id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.description !== undefined
            ? { description: parsed.data.description }
            : {}),
          ...(parsed.data.salePrice !== undefined
            ? { salePrice: parsed.data.salePrice }
            : {}),
          ...(parsed.data.purchasePrice !== undefined
            ? { purchasePrice: parsed.data.purchasePrice }
            : {}),
          ...(parsed.data.stockQuantity !== undefined
            ? { stockQuantity: parsed.data.stockQuantity }
            : {}),
          ...(parsed.data.minimumStock !== undefined
            ? { minimumStock: parsed.data.minimumStock }
            : {}),
          ...(parsed.data.categoryId !== undefined
            ? { categoryId: parsed.data.categoryId }
            : {}),
          ...(parsed.data.active !== undefined
            ? { active: parsed.data.active }
            : {}),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: "PRODUCT_UPDATED",
          metadata: { productId: product.id },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "PRODUCT_NOT_FOUND" ||
        error.message === "CATEGORY_NOT_FOUND")
    ) {
      redirect("/admin?inventoryError=invalid");
    }
    console.error("Product update failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?inventoryError=system");
  }
  redirect("/admin?inventoryCreated=1");
}

export async function archiveProductAction(formData: FormData) {
  const session = await requirePermissionForModule(
    PERMISSIONS.INVENTORY_MANAGE,
    "petshop",
  );
  const parsed = z.object({ productId: z.string().cuid() }).safeParse({
    productId: formData.get("productId"),
  });
  if (!parsed.success) redirect("/admin?inventoryError=invalid");

  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: parsed.data.productId },
      });
      if (!product) throw new Error("PRODUCT_NOT_FOUND");
      await tx.product.update({
        where: { id: product.id },
        data: { active: !product.active },
      });
      await tx.auditLog.create({
        data: {
          actorId: session.userId,
          action: product.active ? "PRODUCT_ARCHIVED" : "PRODUCT_UNARCHIVED",
          metadata: { productId: product.id },
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      redirect("/admin?inventoryError=invalid");
    }
    console.error("Product archive failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    redirect("/admin?inventoryError=system");
  }
  redirect("/admin?inventoryCreated=1");
}
