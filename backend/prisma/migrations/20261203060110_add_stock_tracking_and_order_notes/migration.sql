-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "internalNotes" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "trackStock" BOOLEAN NOT NULL DEFAULT true;

-- Backfill: a product seeded with stock 0 is a made-to-order service, not an
-- item that is out of stock. Only real counted stock keeps trackStock = true.
UPDATE "Product" SET "trackStock" = false WHERE "stock" = 0;
