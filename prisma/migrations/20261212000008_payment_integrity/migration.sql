CREATE TYPE "OrderStatus" AS ENUM (
    'PENDING_PAYMENT',
    'CONFIRMED',
    'FULFILLED',
    'CANCELLED',
    'REFUNDED'
);

CREATE TYPE "FulfillmentStatus" AS ENUM (
    'PENDING',
    'RESERVED',
    'FULFILLED',
    'CANCELLED',
    'RELEASED'
);

CREATE TYPE "PaymentStatus" AS ENUM (
    'PENDING',
    'VERIFIED',
    'FAILED',
    'CANCELLED',
    'REFUNDED'
);

CREATE TYPE "StockReservationStatus" AS ENUM (
    'ACTIVE',
    'RELEASED',
    'CONSUMED',
    'CANCELLED'
);

ALTER TABLE "roles"
ALTER COLUMN "name" TYPE TEXT USING "name"::TEXT;

DROP TYPE "RoleName";

ALTER TABLE "products"
ADD COLUMN "reservedQuantity" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "sales"
ADD COLUMN "orderStatus" "OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
ADD COLUMN "fulfillmentStatus" "FulfillmentStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "fulfilledAt" TIMESTAMP(3),
ADD COLUMN "cancelledAt" TIMESTAMP(3),
ADD COLUMN "refundedAt" TIMESTAMP(3);

UPDATE "sales"
SET
    "orderStatus" = CASE
        WHEN "status" = 'COMPLETED' THEN 'CONFIRMED'::"OrderStatus"
        WHEN "status" = 'CANCELLED' THEN 'CANCELLED'::"OrderStatus"
        WHEN "status" = 'REFUNDED' THEN 'REFUNDED'::"OrderStatus"
        ELSE 'PENDING_PAYMENT'::"OrderStatus"
    END,
    "fulfillmentStatus" = CASE
        WHEN "status" = 'COMPLETED' THEN 'FULFILLED'::"FulfillmentStatus"
        WHEN "status" = 'CANCELLED' THEN 'CANCELLED'::"FulfillmentStatus"
        WHEN "status" = 'REFUNDED' THEN 'RELEASED'::"FulfillmentStatus"
        ELSE 'PENDING'::"FulfillmentStatus"
    END,
    "fulfilledAt" = CASE
        WHEN "status" = 'COMPLETED' THEN "createdAt"
        ELSE NULL
    END,
    "cancelledAt" = CASE
        WHEN "status" = 'CANCELLED' THEN "updatedAt"
        ELSE NULL
    END,
    "refundedAt" = CASE
        WHEN "status" = 'REFUNDED' THEN "updatedAt"
        ELSE NULL
    END;

ALTER TABLE "payments"
ADD COLUMN "idempotencyKey" TEXT,
ADD COLUMN "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "verifiedAt" TIMESTAMP(3),
ADD COLUMN "verifiedById" TEXT;

UPDATE "payments" AS p
SET
    "status" = CASE
        WHEN s."status" = 'COMPLETED' THEN 'VERIFIED'::"PaymentStatus"
        WHEN s."status" = 'REFUNDED' THEN 'REFUNDED'::"PaymentStatus"
        ELSE 'PENDING'::"PaymentStatus"
    END,
    "verifiedAt" = CASE
        WHEN s."status" = 'COMPLETED' THEN p."createdAt"
        ELSE NULL
    END
FROM "sales" AS s
WHERE p."saleId" = s."id";

CREATE UNIQUE INDEX "payments_idempotencyKey_key"
ON "payments"("idempotencyKey");

CREATE TABLE "stock_reservations" (
    "id" TEXT NOT NULL,
    "saleId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "status" "StockReservationStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_reservations_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "stock_reservations_saleId_status_idx"
ON "stock_reservations"("saleId", "status");

CREATE INDEX "stock_reservations_productId_status_expiresAt_idx"
ON "stock_reservations"("productId", "status", "expiresAt");

CREATE TABLE "sale_history" (
    "id" TEXT NOT NULL,
    "saleId" TEXT NOT NULL,
    "actorId" TEXT,
    "event" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sale_history_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "sale_history_saleId_createdAt_idx"
ON "sale_history"("saleId", "createdAt");

CREATE TABLE "payment_history" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "actorId" TEXT,
    "event" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_history_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "payment_history_paymentId_createdAt_idx"
ON "payment_history"("paymentId", "createdAt");

ALTER TABLE "payments"
ADD CONSTRAINT "payments_verifiedById_fkey"
FOREIGN KEY ("verifiedById") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "stock_reservations"
ADD CONSTRAINT "stock_reservations_saleId_fkey"
FOREIGN KEY ("saleId") REFERENCES "sales"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "stock_reservations"
ADD CONSTRAINT "stock_reservations_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "products"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "sale_history"
ADD CONSTRAINT "sale_history_saleId_fkey"
FOREIGN KEY ("saleId") REFERENCES "sales"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "sale_history"
ADD CONSTRAINT "sale_history_actorId_fkey"
FOREIGN KEY ("actorId") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payment_history"
ADD CONSTRAINT "payment_history_paymentId_fkey"
FOREIGN KEY ("paymentId") REFERENCES "payments"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payment_history"
ADD CONSTRAINT "payment_history_actorId_fkey"
FOREIGN KEY ("actorId") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
