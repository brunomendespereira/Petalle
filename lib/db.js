import { PrismaClient } from '@prisma/client';

// Evita múltiplas instâncias do Prisma Client durante hot-reload em dev.
const globalForPrisma = globalThis;

const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

export default db;
