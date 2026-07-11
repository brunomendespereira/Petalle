-- AlterTable
ALTER TABLE "CashEntry" ADD COLUMN "clientGeneratedId" TEXT;

-- AlterTable
ALTER TABLE "Category" ADD COLUMN "clientGeneratedId" TEXT;

-- AlterTable
ALTER TABLE "Client" ADD COLUMN "clientGeneratedId" TEXT;

-- AlterTable
ALTER TABLE "CreditSale" ADD COLUMN "clientGeneratedId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "CashEntry_userId_clientGeneratedId_key" ON "CashEntry"("userId", "clientGeneratedId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_userId_clientGeneratedId_key" ON "Category"("userId", "clientGeneratedId");

-- CreateIndex
CREATE UNIQUE INDEX "Client_userId_clientGeneratedId_key" ON "Client"("userId", "clientGeneratedId");

-- CreateIndex
CREATE UNIQUE INDEX "CreditSale_userId_clientGeneratedId_key" ON "CreditSale"("userId", "clientGeneratedId");

