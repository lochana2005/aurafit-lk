import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

// Recreate client in dev if a stale cached instance lacks newly added models (e.g., idCounter)
const existingPrisma = globalForPrisma.prisma;
const hasCurrentModels = Boolean(
  existingPrisma &&
    (existingPrisma as unknown as { idCounter?: unknown }).idCounter
);

export const prisma = hasCurrentModels
  ? (existingPrisma as PrismaClient)
  : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
