-- Sale status PENDING allows orders to exist before payment verification.
ALTER TYPE "SaleStatus" ADD VALUE 'PENDING';

-- Repair legacy rows where a sale was COMPLETED while its payment was
-- still PENDING (payment verification was never enforced).
UPDATE "sales" AS s
SET "status" = 'PENDING'::"SaleStatus",
    "orderStatus" = 'PENDING_PAYMENT'::"OrderStatus",
    "fulfillmentStatus" = 'PENDING'::"FulfillmentStatus"
WHERE s."status" = 'COMPLETED'
  AND NOT EXISTS (
    SELECT 1
    FROM "payments" AS p
    WHERE p."saleId" = s."id"
      AND p."status" = 'VERIFIED'
  );
