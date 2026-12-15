ALTER TABLE "customer_profiles"
ADD COLUMN "emailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "whatsappNotificationsEnabled" BOOLEAN NOT NULL DEFAULT false;

CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'WHATSAPP');
CREATE TYPE "NotificationDeliveryStatus" AS ENUM (
  'PENDING',
  'PROCESSING',
  'SENT',
  'FAILED',
  'CANCELLED'
);

CREATE TABLE "notification_deliveries" (
  "id" TEXT NOT NULL,
  "notificationId" TEXT NOT NULL,
  "channel" "NotificationChannel" NOT NULL,
  "destination" TEXT NOT NULL,
  "status" "NotificationDeliveryStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastError" TEXT,
  "sentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "notification_deliveries_notificationId_channel_key"
ON "notification_deliveries"("notificationId", "channel");

CREATE INDEX "notification_deliveries_status_createdAt_idx"
ON "notification_deliveries"("status", "createdAt");

ALTER TABLE "notification_deliveries"
ADD CONSTRAINT "notification_deliveries_notificationId_fkey"
FOREIGN KEY ("notificationId")
REFERENCES "notifications"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
