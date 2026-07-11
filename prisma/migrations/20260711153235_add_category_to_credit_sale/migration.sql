-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CreditSale" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "categoryId" TEXT,
    "description" TEXT NOT NULL,
    "value" REAL NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pendente',
    "paidAt" DATETIME,
    "paymentMethod" TEXT,
    "cashEntryId" TEXT,
    "clientGeneratedId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CreditSale_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CreditSale_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CreditSale_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CreditSale_cashEntryId_fkey" FOREIGN KEY ("cashEntryId") REFERENCES "CashEntry" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_CreditSale" ("cashEntryId", "clientGeneratedId", "clientId", "createdAt", "description", "dueDate", "id", "paidAt", "paymentMethod", "status", "updatedAt", "userId", "value") SELECT "cashEntryId", "clientGeneratedId", "clientId", "createdAt", "description", "dueDate", "id", "paidAt", "paymentMethod", "status", "updatedAt", "userId", "value" FROM "CreditSale";
DROP TABLE "CreditSale";
ALTER TABLE "new_CreditSale" RENAME TO "CreditSale";
CREATE UNIQUE INDEX "CreditSale_cashEntryId_key" ON "CreditSale"("cashEntryId");
CREATE INDEX "CreditSale_userId_status_idx" ON "CreditSale"("userId", "status");
CREATE UNIQUE INDEX "CreditSale_userId_clientGeneratedId_key" ON "CreditSale"("userId", "clientGeneratedId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

