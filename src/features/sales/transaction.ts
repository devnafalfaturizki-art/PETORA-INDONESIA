import { Prisma } from "@prisma/client";

type TransactionClient = Prisma.TransactionClient;

export const RESERVATION_TTL_MS = 15 * 60 * 1000;

export type SaleItemInput = {
  productId: string;
  quantity: number;
};

export type SessionActor = {
  userId: string;
  role: string;
};

export type ParsedSaleForm = {
  items: SaleItemInput[];
  discount: Prisma.Decimal;
  tax: Prisma.Decimal;
  paymentMethod: "CASH" | "CARD" | "TRANSFER" | "QRIS" | "OTHER";
  idempotencyKey?: string;
};

export function aggregateSaleItems(items: readonly SaleItemInput[]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(
      item.productId,
      (quantities.get(item.productId) ?? 0) + item.quantity,
    );
  }
  return quantities;
}

export class SaleFormError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SaleFormError";
  }
}

export function parseSaleForm(formData: FormData): ParsedSaleForm {
  const productIds: string[] = [];
  for (const value of formData.getAll("productId")) {
    if (typeof value === "string") productIds.push(value);
  }
  const quantityValues: string[] = [];
  for (const value of formData.getAll("quantity")) {
    if (typeof value === "string") quantityValues.push(value);
  }
  if (productIds.length === 0 || productIds.length !== quantityValues.length) {
    throw new SaleFormError("INVALID_ITEMS");
  }
  const items: SaleItemInput[] = [];
  for (let i = 0; i < productIds.length; i++) {
    const quantity = Number.parseInt(quantityValues[i] ?? "", 10);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new SaleFormError("INVALID_ITEMS");
    }
    items.push({ productId: productIds[i], quantity });
  }

  const discountRaw = formData.get("discount");
  const taxRaw = formData.get("tax");
  const discountValue =
    typeof discountRaw === "string" && discountRaw !== "" ? discountRaw : "0";
  const taxValue = typeof taxRaw === "string" && taxRaw !== "" ? taxRaw : "0";
  let discount: Prisma.Decimal;
  let tax: Prisma.Decimal;
  try {
    discount = new Prisma.Decimal(discountValue);
    tax = new Prisma.Decimal(taxValue);
  } catch {
    throw new SaleFormError("INVALID_AMOUNT");
  }
  if (discount.isNaN() || tax.isNaN() || discount.lt(0) || tax.lt(0)) {
    throw new SaleFormError("INVALID_AMOUNT");
  }
  const paymentMethod = formData.get("paymentMethod");
  if (
    paymentMethod !== "CASH" &&
    paymentMethod !== "CARD" &&
    paymentMethod !== "TRANSFER" &&
    paymentMethod !== "QRIS" &&
    paymentMethod !== "OTHER"
  ) {
    throw new SaleFormError("INVALID_PAYMENT_METHOD");
  }
  const idempotencyKeyRaw = formData.get("idempotencyKey");
  const idempotencyKey =
    idempotencyKeyRaw && String(idempotencyKeyRaw) !== ""
      ? String(idempotencyKeyRaw)
      : undefined;
  return { items, discount, tax, paymentMethod, idempotencyKey };
}

export async function createSaleTransaction(
  tx: TransactionClient,
  actor: SessionActor,
  formData: FormData,
  customerProfileId?: string,
) {
  const parsed = parseSaleForm(formData);
  const paymentIdempotencyKey = parsed.idempotencyKey ?? crypto.randomUUID();

  // Validate items against products and available (unreserved) stock.
  // Aggregate quantity per productId.
  const qtyByProduct = aggregateSaleItems(parsed.items);

  const products = new Map<
    string,
    {
      id: string;
      active: boolean;
      salePrice: Prisma.Decimal;
      stockQuantity: number;
      reservedQuantity: number;
    }
  >();
  for (const [productId, qty] of qtyByProduct) {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        active: true,
        salePrice: true,
        stockQuantity: true,
        reservedQuantity: true,
      },
    });
    if (!product || !product.active) throw new Error("PRODUCT_NOT_AVAILABLE");
    if (product.stockQuantity - product.reservedQuantity < qty) {
      throw new Error("INSUFFICIENT_STOCK");
    }
    products.set(productId, product);
    const updated = await tx.$executeRaw`
      UPDATE "products"
      SET "reservedQuantity" = "reservedQuantity" + ${qty}
      WHERE "id" = ${productId}
        AND "stockQuantity" - "reservedQuantity" >= ${qty}
    `;
    if (updated !== 1) throw new Error("INSUFFICIENT_STOCK");
  }

  // Build totals.
  let subtotal = new Prisma.Decimal(0);
  for (const item of parsed.items) {
    const product = products.get(item.productId)!;
    subtotal = subtotal.plus(product.salePrice.mul(item.quantity));
  }
  if (parsed.discount.gt(subtotal)) throw new Error("INVALID_AMOUNT");
  const total = subtotal.minus(parsed.discount).plus(parsed.tax);

  // Create sale in PENDING state; payment follows.
  const reference = `SALE-${Math.random().toString(36).slice(2)}`;
  const sale = await tx.sale.create({
    data: {
      reference,
      createdById: actor.userId,
      status: "PENDING",
      orderStatus: "PENDING_PAYMENT",
      fulfillmentStatus: "PENDING",
      subtotal,
      discount: parsed.discount,
      tax: parsed.tax,
      total,
      customerProfileId,
    },
  });

  for (const item of parsed.items) {
    const product = products.get(item.productId)!;
    await tx.saleItem.create({
      data: {
        saleId: sale.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.salePrice,
        subtotal: product.salePrice.mul(item.quantity),
      },
    });
  }

  // Idempotent payment creation.
  let payment;
  if (paymentIdempotencyKey) {
    const existing = await tx.payment.findUnique({
      where: { idempotencyKey: paymentIdempotencyKey },
    });
    if (existing) {
      if (existing.saleId !== sale.id)
        throw new Error("IDEMPOTENCY_KEY_CONFLICT");
      payment = existing;
    } else {
      payment = await tx.payment.create({
        data: {
          saleId: sale.id,
          method: parsed.paymentMethod,
          amount: total,
          idempotencyKey: paymentIdempotencyKey,
        },
      });
    }
  } else {
    payment = await tx.payment.create({
      data: {
        saleId: sale.id,
        method: parsed.paymentMethod,
        amount: total,
      },
    });
  }

  // Stock reservations (hold stock until payment is confirmed).
  for (const item of parsed.items) {
    await tx.stockReservation.create({
      data: {
        saleId: sale.id,
        productId: item.productId,
        quantity: item.quantity,
        status: "ACTIVE",
        expiresAt: new Date(Date.now() + RESERVATION_TTL_MS),
      },
    });
  }

  await tx.saleHistory.create({
    data: {
      saleId: sale.id,
      actorId: actor.userId,
      event: "SALE_CREATED",
      metadata: { saleId: sale.id, reference: sale.reference },
    },
  });
  await tx.paymentHistory.create({
    data: {
      paymentId: payment.id,
      actorId: actor.userId,
      event: "PAYMENT_CREATED",
      metadata: { saleId: sale.id, idempotencyKey: paymentIdempotencyKey },
    },
  });
  await tx.auditLog.create({
    data: {
      actorId: actor.userId,
      action: "SALE_CREATED",
      metadata: { saleId: sale.id, reference: sale.reference },
    },
  });

  return { sale, payment };
}

export async function confirmPaymentTransaction(
  tx: TransactionClient,
  actor: SessionActor,
  idempotencyKey: string,
) {
  const payment = await tx.payment.findUnique({
    where: { idempotencyKey },
    include: { sale: { include: { reservations: true } } },
  });
  if (!payment || payment.status !== "PENDING")
    throw new Error("PAYMENT_NOT_PENDING");

  const verifiedPayment = await tx.payment.updateMany({
    where: { id: payment.id, status: "PENDING" },
    data: {
      status: "VERIFIED",
      verifiedAt: new Date(),
      verifiedById: actor.userId,
    },
  });
  if (verifiedPayment.count !== 1) {
    throw new Error("PAYMENT_NOT_PENDING");
  }
  await tx.paymentHistory.create({
    data: {
      paymentId: payment.id,
      actorId: actor.userId,
      event: "PAYMENT_VERIFIED",
      metadata: { saleId: payment.saleId },
    },
  });

  const sale = await tx.sale.findUnique({
    where: { id: payment.saleId },
    include: { reservations: true },
  });
  if (!sale || sale.status !== "PENDING")
    throw new Error("SALE_NOT_PAYMENT_PENDING");
  if (sale.reservations.some((r) => r.status === "RELEASED")) {
    throw new Error("SALE_RESERVATION_EXPIRED");
  }
  const completedSale = await tx.sale.updateMany({
    where: { id: sale.id, status: "PENDING" },
    data: {
      status: "COMPLETED",
      orderStatus: "CONFIRMED",
      fulfillmentStatus: "FULFILLED",
      fulfilledAt: new Date(),
    },
  });
  if (completedSale.count !== 1) {
    throw new Error("SALE_NOT_PAYMENT_PENDING");
  }
  await tx.saleHistory.create({
    data: {
      saleId: sale.id,
      actorId: actor.userId,
      event: "PAYMENT_VERIFIED",
      metadata: { saleId: sale.id },
    },
  });

  for (const reservation of sale.reservations) {
    if (reservation.status !== "ACTIVE") continue;
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: "CONSUMED" },
    });
    await tx.product.update({
      where: { id: reservation.productId },
      data: {
        reservedQuantity: { decrement: reservation.quantity },
        stockQuantity: { decrement: reservation.quantity },
      },
    });
    await tx.inventoryMovement.create({
      data: {
        productId: reservation.productId,
        createdById: actor.userId,
        type: "SALE",
        quantityChange: -reservation.quantity,
        reference: sale.reference,
      },
    });
  }
  return { sale, payment };
}

export async function refundSaleTransaction(
  tx: TransactionClient,
  actor: SessionActor,
  saleId: string,
) {
  const sale = await tx.sale.findUnique({
    where: { id: saleId },
    include: { items: true, payments: true, reservations: true },
  });
  if (!sale || sale.status !== "COMPLETED")
    throw new Error("SALE_NOT_REFUNDABLE");
  const payment = sale.payments.find((p) => p.status === "VERIFIED");
  if (!payment) throw new Error("SALE_NOT_REFUNDABLE");

  const refundedSale = await tx.sale.updateMany({
    where: { id: sale.id, status: "COMPLETED" },
    data: {
      status: "REFUNDED",
      orderStatus: "REFUNDED",
      fulfillmentStatus: "RELEASED",
      refundedAt: new Date(),
    },
  });
  if (refundedSale.count !== 1) {
    throw new Error("SALE_NOT_REFUNDABLE");
  }
  const refundedPayment = await tx.payment.updateMany({
    where: { id: payment.id, status: "VERIFIED" },
    data: { status: "REFUNDED" },
  });
  if (refundedPayment.count !== 1) {
    throw new Error("SALE_NOT_REFUNDABLE");
  }
  await tx.paymentHistory.create({
    data: {
      paymentId: payment.id,
      actorId: actor.userId,
      event: "PAYMENT_REFUNDED",
      metadata: { saleId: sale.id },
    },
  });
  for (const item of sale.items) {
    await tx.product.update({
      where: { id: item.productId },
      data: { stockQuantity: { increment: item.quantity } },
    });
    await tx.inventoryMovement.create({
      data: {
        productId: item.productId,
        createdById: actor.userId,
        type: "RETURN",
        quantityChange: item.quantity,
        reference: sale.reference,
      },
    });
  }
  for (const reservation of sale.reservations) {
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: "RELEASED" },
    });
  }
  await tx.saleHistory.create({
    data: {
      saleId: sale.id,
      actorId: actor.userId,
      event: "SALE_REFUNDED",
      metadata: { saleId: sale.id },
    },
  });
  await tx.auditLog.create({
    data: {
      actorId: actor.userId,
      action: "SALE_REFUNDED",
      metadata: { saleId: sale.id, reference: sale.reference },
    },
  });
  return { sale };
}

export async function cancelSaleTransaction(
  tx: TransactionClient,
  actor: SessionActor,
  saleId: string,
) {
  const sale = await tx.sale.findUnique({
    where: { id: saleId },
    include: { reservations: true },
  });
  if (!sale || sale.status !== "PENDING")
    throw new Error("SALE_NOT_CANCELLABLE");
  const cancelledSale = await tx.sale.updateMany({
    where: { id: sale.id, status: "PENDING" },
    data: {
      status: "CANCELLED",
      orderStatus: "CANCELLED",
      fulfillmentStatus: "CANCELLED",
      cancelledAt: new Date(),
    },
  });
  if (cancelledSale.count !== 1) {
    throw new Error("SALE_NOT_CANCELLABLE");
  }
  for (const reservation of sale.reservations) {
    if (reservation.status !== "ACTIVE") continue;
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: "RELEASED" },
    });
    await tx.product.update({
      where: { id: reservation.productId },
      data: { reservedQuantity: { decrement: reservation.quantity } },
    });
  }
  await tx.saleHistory.create({
    data: {
      saleId: sale.id,
      actorId: actor.userId,
      event: "SALE_CANCELLED",
      metadata: { saleId: sale.id },
    },
  });
  return { sale };
}

export async function releaseExpiredReservations(tx: TransactionClient) {
  const expired = await tx.stockReservation.findMany({
    where: { status: "ACTIVE", expiresAt: { lt: new Date() } },
  });
  for (const reservation of expired) {
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { status: "RELEASED" },
    });
    await tx.product.update({
      where: { id: reservation.productId },
      data: { reservedQuantity: { decrement: reservation.quantity } },
    });
  }
  return expired.length;
}
