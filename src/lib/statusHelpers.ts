import { prisma } from "@/lib/prisma";

export async function getRoleByCode(code: string) {
  const role = await prisma.role.findUnique({ where: { code } });
  if (!role) throw new Error(`Missing Role lookup: ${code}`);
  return role;
}

export async function getGeneralStatusByCode(code: string) {
  const status = await prisma.generalStatus.findUnique({ where: { code } });
  if (!status) throw new Error(`Missing GeneralStatus lookup: ${code}`);
  return status;
}

export async function getOrderStatusByCode(code: string) {
  const status = await prisma.orderStatus.findUnique({ where: { code } });
  if (!status) throw new Error(`Missing OrderStatus lookup: ${code}`);
  return status;
}

export async function getPaymentStatusByCode(code: string) {
  const status = await prisma.paymentStatus.findUnique({ where: { code } });
  if (!status) throw new Error(`Missing PaymentStatus lookup: ${code}`);
  return status;
}

export async function getPayoutStatusByCode(code: string) {
  const status = await prisma.payoutStatus.findUnique({ where: { code } });
  if (!status) throw new Error(`Missing PayoutStatus lookup: ${code}`);
  return status;
}

export async function getTicketStatusByCode(code: string) {
  const status = await prisma.ticketStatus.findUnique({ where: { code } });
  if (!status) throw new Error(`Missing TicketStatus lookup: ${code}`);
  return status;
}

/**
 * Auto-Sync Product Status Rule:
 * Whenever stock changes in any API route:
 *   stock === 0 -> OUT_OF_STOCK
 *   stock <= lowStockLimit -> LOW_STOCK
 *   stock > lowStockLimit -> ACTIVE
 *   (unless current status is DRAFT or ARCHIVED)
 */
export async function resolveProductStockStatusId(
  stock: number,
  lowStockLimit: number,
  currentStatusCode?: string | null
): Promise<string> {
  if (currentStatusCode === "DRAFT" || currentStatusCode === "ARCHIVED") {
    const preserved = await getGeneralStatusByCode(currentStatusCode);
    return preserved.id;
  }
  const targetCode =
    stock <= 0
      ? "OUT_OF_STOCK"
      : stock <= lowStockLimit
      ? "LOW_STOCK"
      : "ACTIVE";
  const status = await getGeneralStatusByCode(targetCode);
  return status.id;
}

export function parseJsonValue<T>(val: unknown, fallback: T): T {
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  if (val === null || val === undefined) return fallback;
  return val as T;
}
