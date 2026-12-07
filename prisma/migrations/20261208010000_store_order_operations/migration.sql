CREATE TYPE "OrderSource" AS ENUM ('ONLINE', 'WALK_IN');

ALTER TABLE "PickupRequest"
  ADD COLUMN "source" "OrderSource" NOT NULL DEFAULT 'ONLINE',
  ADD COLUMN "totalAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "paidAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN "paymentMethod" TEXT;

CREATE TABLE "OrderItem" (
  "id" TEXT NOT NULL,
  "pickupId" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "unitPrice" DECIMAL(10,2) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OrderItem_pickupId_fkey" FOREIGN KEY ("pickupId") REFERENCES "PickupRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "OrderItem_pickupId_idx" ON "OrderItem"("pickupId");
