import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import {
  confirmPaymentTransaction,
  createSaleTransaction,
} from "./transaction";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
let userId = "";
let categoryId = "";
let productId = "";
let saleId = "";
let paymentKey = "";

describe("POS stock transaction integration", () => {
  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "POS Integration",
        email: `pos-${suffix}@example.test`,
        passwordHash: "integration-only",
      },
    });
    userId = user.id;

    const category = await prisma.productCategory.create({
      data: { name: `POS-${suffix}` },
    });
    categoryId = category.id;

    const product = await prisma.product.create({
      data: {
        categoryId,
        sku: `POS-${suffix}`,
        name: "POS Integration Product",
        purchasePrice: "10000",
        salePrice: "15000",
        stockQuantity: 10,
        reservedQuantity: 0,
      },
    });
    productId = product.id;
  });

  afterAll(async () => {
    if (saleId) {
      await prisma.inventoryMovement.deleteMany({
        where: { productId },
      });
      await prisma.sale.delete({ where: { id: saleId } });
    }
    if (productId) {
      await prisma.product.delete({ where: { id: productId } });
    }
    if (categoryId) {
      await prisma.productCategory.delete({ where: { id: categoryId } });
    }
    if (userId) {
      await prisma.user.delete({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("reserves stock once and consumes it after payment confirmation", async () => {
    const formData = new FormData();
    formData.append("productId", productId);
    formData.append("quantity", "3");
    formData.append("paymentMethod", "CASH");

    await prisma.$transaction(async (tx) => {
      const result = await createSaleTransaction(
        tx,
        { userId, role: "PETSHOP_STAFF" },
        formData,
      );
      saleId = result.sale.id;
      paymentKey = result.payment.idempotencyKey ?? "";
    });

    const reserved = await prisma.product.findUniqueOrThrow({
      where: { id: productId },
      select: { stockQuantity: true, reservedQuantity: true },
    });
    expect(reserved).toEqual({
      stockQuantity: 10,
      reservedQuantity: 3,
    });

    await prisma.$transaction(async (tx) => {
      await confirmPaymentTransaction(
        tx,
        { userId, role: "PETSHOP_STAFF" },
        paymentKey,
      );
    });

    const consumed = await prisma.product.findUniqueOrThrow({
      where: { id: productId },
      select: { stockQuantity: true, reservedQuantity: true },
    });
    expect(consumed).toEqual({
      stockQuantity: 7,
      reservedQuantity: 0,
    });

    await expect(
      prisma.$transaction(async (tx) => {
        await confirmPaymentTransaction(
          tx,
          { userId, role: "PETSHOP_STAFF" },
          paymentKey,
        );
      }),
    ).rejects.toThrow("PAYMENT_NOT_PENDING");
  });
});
