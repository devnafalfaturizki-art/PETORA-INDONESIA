CREATE TYPE "AppointmentStatus" AS ENUM (
    'REQUESTED',
    'CONFIRMED',
    'CHECKED_IN',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED'
);

CREATE TABLE "services" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(65,30) NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "veterinarian_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "licenseNumber" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "veterinarian_profiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "customerProfileId" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "veterinarianProfileId" TEXT,
    "createdById" TEXT NOT NULL,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'REQUESTED',
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "appointment_services" (
    "appointmentId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "price" DECIMAL(65,30) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "appointment_services_pkey" PRIMARY KEY ("appointmentId","serviceId")
);

CREATE TABLE "medical_records" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT,
    "petId" TEXT NOT NULL,
    "veterinarianProfileId" TEXT NOT NULL,
    "recordedById" TEXT NOT NULL,
    "chiefComplaint" TEXT NOT NULL,
    "examination" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medical_records_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "vital_signs" (
    "id" TEXT NOT NULL,
    "medicalRecordId" TEXT NOT NULL,
    "weightKg" DECIMAL(65,30),
    "temperatureC" DECIMAL(65,30),
    "heartRate" INTEGER,
    "respiratoryRate" INTEGER,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vital_signs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "diagnoses" (
    "id" TEXT NOT NULL,
    "medicalRecordId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "diagnoses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "treatments" (
    "id" TEXT NOT NULL,
    "medicalRecordId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "performedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "treatments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "prescriptions" (
    "id" TEXT NOT NULL,
    "medicalRecordId" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "prescription_items" (
    "id" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,

    CONSTRAINT "prescription_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "vaccines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "manufacturer" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vaccines_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "vaccination_records" (
    "id" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "vaccineId" TEXT NOT NULL,
    "veterinarianProfileId" TEXT NOT NULL,
    "recordedById" TEXT NOT NULL,
    "administeredAt" TIMESTAMP(3) NOT NULL,
    "batchNumber" TEXT,
    "nextDueAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vaccination_records_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "services_name_key" ON "services"("name");
CREATE UNIQUE INDEX "veterinarian_profiles_userId_key" ON "veterinarian_profiles"("userId");
CREATE UNIQUE INDEX "medical_records_appointmentId_key" ON "medical_records"("appointmentId");
CREATE UNIQUE INDEX "vaccines_name_key" ON "vaccines"("name");
CREATE INDEX "appointments_customerProfileId_scheduledAt_idx" ON "appointments"("customerProfileId", "scheduledAt");
CREATE INDEX "appointments_petId_scheduledAt_idx" ON "appointments"("petId", "scheduledAt");
CREATE INDEX "appointments_veterinarianProfileId_scheduledAt_idx" ON "appointments"("veterinarianProfileId", "scheduledAt");
CREATE INDEX "appointments_status_scheduledAt_idx" ON "appointments"("status", "scheduledAt");
CREATE INDEX "medical_records_petId_createdAt_idx" ON "medical_records"("petId", "createdAt");
CREATE INDEX "medical_records_veterinarianProfileId_createdAt_idx" ON "medical_records"("veterinarianProfileId", "createdAt");
CREATE INDEX "vital_signs_medicalRecordId_recordedAt_idx" ON "vital_signs"("medicalRecordId", "recordedAt");
CREATE INDEX "diagnoses_medicalRecordId_createdAt_idx" ON "diagnoses"("medicalRecordId", "createdAt");
CREATE INDEX "treatments_medicalRecordId_performedAt_idx" ON "treatments"("medicalRecordId", "performedAt");
CREATE INDEX "prescriptions_medicalRecordId_createdAt_idx" ON "prescriptions"("medicalRecordId", "createdAt");
CREATE INDEX "prescription_items_prescriptionId_idx" ON "prescription_items"("prescriptionId");
CREATE INDEX "vaccination_records_petId_administeredAt_idx" ON "vaccination_records"("petId", "administeredAt");
CREATE INDEX "vaccination_records_vaccineId_administeredAt_idx" ON "vaccination_records"("vaccineId", "administeredAt");

ALTER TABLE "veterinarian_profiles"
ADD CONSTRAINT "veterinarian_profiles_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "appointments"
ADD CONSTRAINT "appointments_customerProfileId_fkey"
FOREIGN KEY ("customerProfileId") REFERENCES "customer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "appointments"
ADD CONSTRAINT "appointments_petId_fkey"
FOREIGN KEY ("petId") REFERENCES "pets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "appointments"
ADD CONSTRAINT "appointments_veterinarianProfileId_fkey"
FOREIGN KEY ("veterinarianProfileId") REFERENCES "veterinarian_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "appointments"
ADD CONSTRAINT "appointments_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "appointment_services"
ADD CONSTRAINT "appointment_services_appointmentId_fkey"
FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "appointment_services"
ADD CONSTRAINT "appointment_services_serviceId_fkey"
FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "medical_records"
ADD CONSTRAINT "medical_records_appointmentId_fkey"
FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "medical_records"
ADD CONSTRAINT "medical_records_petId_fkey"
FOREIGN KEY ("petId") REFERENCES "pets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "medical_records"
ADD CONSTRAINT "medical_records_veterinarianProfileId_fkey"
FOREIGN KEY ("veterinarianProfileId") REFERENCES "veterinarian_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "medical_records"
ADD CONSTRAINT "medical_records_recordedById_fkey"
FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "vital_signs"
ADD CONSTRAINT "vital_signs_medicalRecordId_fkey"
FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "diagnoses"
ADD CONSTRAINT "diagnoses_medicalRecordId_fkey"
FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "treatments"
ADD CONSTRAINT "treatments_medicalRecordId_fkey"
FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "prescriptions"
ADD CONSTRAINT "prescriptions_medicalRecordId_fkey"
FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "prescription_items"
ADD CONSTRAINT "prescription_items_prescriptionId_fkey"
FOREIGN KEY ("prescriptionId") REFERENCES "prescriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "vaccination_records"
ADD CONSTRAINT "vaccination_records_petId_fkey"
FOREIGN KEY ("petId") REFERENCES "pets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "vaccination_records"
ADD CONSTRAINT "vaccination_records_vaccineId_fkey"
FOREIGN KEY ("vaccineId") REFERENCES "vaccines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "vaccination_records"
ADD CONSTRAINT "vaccination_records_veterinarianProfileId_fkey"
FOREIGN KEY ("veterinarianProfileId") REFERENCES "veterinarian_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "vaccination_records"
ADD CONSTRAINT "vaccination_records_recordedById_fkey"
FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
