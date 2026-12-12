CREATE TYPE "GroomingStatus" AS ENUM ('REQUESTED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE "InpatientStatus" AS ENUM ('ADMITTED', 'MONITORING', 'DISCHARGED', 'CANCELLED');
CREATE TYPE "NotificationType" AS ENUM ('APPOINTMENT', 'VACCINATION', 'GENERAL');

CREATE TABLE "grooming_jobs" (
    "id" TEXT NOT NULL,
    "customerProfileId" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "status" "GroomingStatus" NOT NULL DEFAULT 'REQUESTED',
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "grooming_jobs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "inpatient_stays" (
    "id" TEXT NOT NULL,
    "customerProfileId" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "status" "InpatientStatus" NOT NULL DEFAULT 'ADMITTED',
    "kennel" TEXT NOT NULL,
    "admittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dischargedAt" TIMESTAMP(3),
    "monitoringNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "inpatient_stays_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "customerProfileId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "grooming_jobs_customerProfileId_scheduledAt_idx" ON "grooming_jobs"("customerProfileId", "scheduledAt");
CREATE INDEX "grooming_jobs_petId_scheduledAt_idx" ON "grooming_jobs"("petId", "scheduledAt");
CREATE INDEX "grooming_jobs_status_scheduledAt_idx" ON "grooming_jobs"("status", "scheduledAt");
CREATE INDEX "inpatient_stays_customerProfileId_admittedAt_idx" ON "inpatient_stays"("customerProfileId", "admittedAt");
CREATE INDEX "inpatient_stays_petId_admittedAt_idx" ON "inpatient_stays"("petId", "admittedAt");
CREATE INDEX "inpatient_stays_status_admittedAt_idx" ON "inpatient_stays"("status", "admittedAt");
CREATE INDEX "notifications_customerProfileId_createdAt_idx" ON "notifications"("customerProfileId", "createdAt");
CREATE INDEX "notifications_customerProfileId_readAt_idx" ON "notifications"("customerProfileId", "readAt");

ALTER TABLE "grooming_jobs" ADD CONSTRAINT "grooming_jobs_customerProfileId_fkey"
FOREIGN KEY ("customerProfileId") REFERENCES "customer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "grooming_jobs" ADD CONSTRAINT "grooming_jobs_petId_fkey"
FOREIGN KEY ("petId") REFERENCES "pets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "grooming_jobs" ADD CONSTRAINT "grooming_jobs_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inpatient_stays" ADD CONSTRAINT "inpatient_stays_customerProfileId_fkey"
FOREIGN KEY ("customerProfileId") REFERENCES "customer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "inpatient_stays" ADD CONSTRAINT "inpatient_stays_petId_fkey"
FOREIGN KEY ("petId") REFERENCES "pets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inpatient_stays" ADD CONSTRAINT "inpatient_stays_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_customerProfileId_fkey"
FOREIGN KEY ("customerProfileId") REFERENCES "customer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
