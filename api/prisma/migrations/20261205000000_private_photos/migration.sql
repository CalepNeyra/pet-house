ALTER TABLE "User"
    ADD COLUMN "phone" TEXT,
    ADD COLUMN "address" TEXT,
    ADD COLUMN "googlePhotoHandled" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "PrivatePhoto" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "petId" TEXT,
    "content" BYTEA NOT NULL,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "PrivatePhoto_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PrivatePhoto_one_owner" CHECK (num_nonnulls("userId", "petId") = 1),
    CONSTRAINT "PrivatePhoto_content_limit" CHECK (octet_length("content") BETWEEN 1 AND 1048576),
    CONSTRAINT "PrivatePhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT "PrivatePhoto_petId_fkey" FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON UPDATE CASCADE ON DELETE CASCADE
);
CREATE UNIQUE INDEX "PrivatePhoto_userId_key" ON "PrivatePhoto" ("userId");
CREATE UNIQUE INDEX "PrivatePhoto_petId_key" ON "PrivatePhoto" ("petId");
