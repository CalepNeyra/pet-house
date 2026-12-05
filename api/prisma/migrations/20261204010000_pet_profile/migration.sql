ALTER TYPE "Species" ADD VALUE 'RABBIT';
ALTER TYPE "Species" ADD VALUE 'BIRD';
ALTER TYPE "Species" ADD VALUE 'RODENT';

CREATE TYPE "PetSex" AS ENUM ('MALE', 'FEMALE');

ALTER TABLE "Pet"
  ADD COLUMN "otherSpecies" TEXT,
  ADD COLUMN "sex" "PetSex",
  ADD COLUMN "approximateAgeMonths" INTEGER,
  ADD COLUMN "weightKg" DOUBLE PRECISION,
  ADD COLUMN "sterilized" BOOLEAN,
  ADD COLUMN "ownerNotes" TEXT,
  ADD CONSTRAINT "Pet_birth_or_approximate_age_check" CHECK ("birthDate" IS NULL OR "approximateAgeMonths" IS NULL),
  ADD CONSTRAINT "Pet_approximate_age_check" CHECK ("approximateAgeMonths" BETWEEN 0 AND 1200),
  ADD CONSTRAINT "Pet_weight_check" CHECK ("weightKg" BETWEEN 0.001 AND 1000);
