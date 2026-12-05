CREATE TYPE "ContactTopic" AS ENUM ('GENERAL', 'SERVICES', 'APPOINTMENTS', 'ACCOUNT', 'SUGGESTIONS', 'OTHER');
CREATE TYPE "ContactStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'RESOLVED');

CREATE TABLE "ContactInquiry" (
  "id" TEXT PRIMARY KEY,
  "requestId" TEXT NOT NULL,
  "fingerprint" TEXT NOT NULL,
  "window" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "topic" "ContactTopic" NOT NULL,
  "message" TEXT NOT NULL,
  "status" "ContactStatus" NOT NULL DEFAULT 'PENDING',
  "consentAt" TIMESTAMPTZ(3) NOT NULL,
  "receivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL
);

CREATE UNIQUE INDEX "ContactInquiry_requestId_key" ON "ContactInquiry"("requestId");
CREATE UNIQUE INDEX "ContactInquiry_fingerprint_window_key" ON "ContactInquiry"("fingerprint", "window");
CREATE INDEX "ContactInquiry_status_receivedAt_idx" ON "ContactInquiry"("status", "receivedAt");
CREATE INDEX "ContactInquiry_receivedAt_idx" ON "ContactInquiry"("receivedAt");
