import { Prisma, PrismaClient } from "@prisma/client";

export type PrismaTx = PrismaClient | Prisma.TransactionClient;

export const ID_PREFIXES = {
  PRODUCT: "LI-AF",
  CATEGORY: "CAT",
  BRAND: "BRD",
  USER: "USR",
  ADDRESS: "ADR",
  WATCHLIST: "WL",
  SAVED_STACK: "STK",
  BATCH: "BCH",
  ORDER: "ORD-2026",
  ORDER_ITEM: "OIT",
  ORDER_HISTORY: "OSH",
  POS_SALE: "POS-2026",
  POS_ITEM: "PIT",
  PARTNER: "PTR",
  PROMO: "PRM",
  PAYOUT: "PAY",
  STOCK_LOG: "LOG",
  CONTACT_MSG: "MSG",
  OTP: "OTP",
} as const;

/**
 * Atomically increments `IdCounter` for the given prefix and returns
 * a formatted sequential ID such as `LI-AF-001`, `CAT-001`, or `ORD-2026-001`.
 */
export async function generateNextId(
  txOrPrisma: PrismaTx,
  prefix: string,
  padLength = 3
): Promise<string> {
  const cleanPrefix = prefix.trim().toUpperCase();

  if (!txOrPrisma?.idCounter) {
    throw new Error(
      `Prisma client is missing idCounter model while generating ${cleanPrefix}`
    );
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const counter = await txOrPrisma.idCounter.upsert({
        where: { prefix: cleanPrefix },
        update: { lastValue: { increment: 1 } },
        create: { prefix: cleanPrefix, lastValue: 1 },
      });
      return `${cleanPrefix}-${String(counter.lastValue).padStart(padLength, "0")}`;
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === "P2002") {
        // Concurrent first insert for this prefix; retry upsert/increment
        continue;
      }
      throw err;
    }
  }

  throw new Error(`Failed to generate sequential ID for prefix: ${cleanPrefix}`);
}
