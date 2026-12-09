import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

// Recreate client in dev if a stale cached instance lacks newly added models
const existingPrisma = globalForPrisma.prisma;
const hasCurrentModels = Boolean(
  existingPrisma &&
    (existingPrisma as unknown as { idCounter?: unknown }).idCounter &&
    (existingPrisma as unknown as { smtpSetting?: unknown }).smtpSetting &&
    (existingPrisma as unknown as { whatsAppSetting?: unknown }).whatsAppSetting &&
    (existingPrisma as unknown as { passwordResetToken?: unknown })
      .passwordResetToken
);

export const prisma = hasCurrentModels
  ? (existingPrisma as PrismaClient)
  : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
