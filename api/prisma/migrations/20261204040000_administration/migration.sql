ALTER TABLE "Service" ADD COLUMN "durationMinutes" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "Service" ADD CONSTRAINT "service_duration" CHECK ("durationMinutes" BETWEEN 15 AND 180 AND "durationMinutes" % 15 = 0);
ALTER TABLE "Appointment" ADD COLUMN "durationMinutes" INTEGER NOT NULL DEFAULT 30, ADD COLUMN "priceCents" INTEGER;
CREATE TABLE "ClinicSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "hours" TEXT,
    CONSTRAINT "ClinicSettings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "clinic_settings_singleton" CHECK ("id" = 1)
);
