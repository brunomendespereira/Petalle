-- Pagamento parcial de vendas a prazo:
--   * CashEntry ganha creditSaleId (1:N — cada recebimento é um lançamento);
--   * CreditSale ganha paidValue e perde cashEntryId/paymentMethod.
-- Backfills (editados manualmente sobre o SQL gerado pelo Prisma):
--   * creditSaleId herda o vínculo antigo via CreditSale.cashEntryId — por isso
--     o redefine de CashEntry PRECISA rodar antes do de CreditSale (que dropa
--     a coluna cashEntryId);
--   * paidValue = value para vendas já pagas, 0 para pendentes.

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CashEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "value" REAL NOT NULL,
    "categoryId" TEXT,
    "clientId" TEXT,
    "paymentMethod" TEXT NOT NULL,
    "description" TEXT,
    "creditSaleId" TEXT,
    "clientGeneratedId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CashEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CashEntry_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CashEntry_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CashEntry_creditSaleId_fkey" FOREIGN KEY ("creditSaleId") REFERENCES "CreditSale" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_CashEntry" ("categoryId", "clientGeneratedId", "clientId", "createdAt", "creditSaleId", "date", "description", "id", "paymentMethod", "type", "updatedAt", "userId", "value")
SELECT "categoryId", "clientGeneratedId", "clientId", "createdAt",
    (SELECT "cs"."id" FROM "CreditSale" "cs" WHERE "cs"."cashEntryId" = "CashEntry"."id"),
    "date", "description", "id", "paymentMethod", "type", "updatedAt", "userId", "value"
FROM "CashEntry";
DROP TABLE "CashEntry";
ALTER TABLE "new_CashEntry" RENAME TO "CashEntry";
CREATE INDEX "CashEntry_userId_date_idx" ON "CashEntry"("userId", "date");
CREATE INDEX "CashEntry_creditSaleId_idx" ON "CashEntry"("creditSaleId");
CREATE UNIQUE INDEX "CashEntry_userId_clientGeneratedId_key" ON "CashEntry"("userId", "clientGeneratedId");
CREATE TABLE "new_CreditSale" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "categoryId" TEXT,
    "description" TEXT NOT NULL,
    "value" REAL NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "paidValue" REAL NOT NULL DEFAULT 0,
    "paidAt" DATETIME,
    "clientGeneratedId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CreditSale_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CreditSale_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CreditSale_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_CreditSale" ("categoryId", "clientGeneratedId", "clientId", "createdAt", "description", "dueDate", "id", "paidAt", "paidValue", "status", "updatedAt", "userId", "value")
SELECT "categoryId", "clientGeneratedId", "clientId", "createdAt", "description", "dueDate", "id", "paidAt",
    CASE WHEN "status" = 'paga' THEN "value" ELSE 0 END,
    "status", "updatedAt", "userId", "value"
FROM "CreditSale";
DROP TABLE "CreditSale";
ALTER TABLE "new_CreditSale" RENAME TO "CreditSale";
CREATE INDEX "CreditSale_userId_status_idx" ON "CreditSale"("userId", "status");
CREATE UNIQUE INDEX "CreditSale_userId_clientGeneratedId_key" ON "CreditSale"("userId", "clientGeneratedId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
