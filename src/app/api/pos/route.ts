import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import {
  getGeneralStatusByCode,
  getPaymentStatusByCode,
  resolveProductStockStatusId,
} from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

export async function GET() {
  try {
    const sales = await prisma.posSale.findMany({
      include: {
        cashier: { select: { id: true, name: true, email: true } },
        paymentStatus: true,
        status: true,
        promoCode: true,
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json(sales);
  } catch (err) {
    console.error("[GET /api/pos]", err);
    return NextResponse.json({ error: "Failed to fetch POS sales" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const session = await getServerSession();
    const {
      invoiceNumber: rawInvoice,
      receiptNumber,
      customerName,
      customerPhone,
      city,
      orderSource,
      paymentMethod,
      promoCode,
      subtotal,
      discountAmount,
      totalAmount,
      items,
    } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "POS bill items are required" }, { status: 400 });
    }

    const payCode =
      String(paymentMethod || "").toUpperCase().includes("KOKO")
        ? "KOKO_INSTALLMENT_ACTIVE"
        : "PAID";

    const [activeStatus, payStatus] = await Promise.all([
      getGeneralStatusByCode("ACTIVE"),
      getPaymentStatusByCode(payCode),
    ]);

    const posId = await generateNextId(prisma, ID_PREFIXES.POS_SALE);
    const invoiceNumber = rawInvoice || receiptNumber || posId;

    let promoId: string | null = null;
    if (promoCode) {
      const p = await prisma.promoCode.findUnique({ where: { code: String(promoCode).toUpperCase() } });
      if (p) {
        promoId = p.id;
        await prisma.promoCode.update({ where: { id: p.id }, data: { usageCount: { increment: 1 } } });
      }
    }

    const resolvedItems: Array<{
      id: string;
      productId: string;
      productName: string;
      flavor: string | null;
      quantity: number;
      unitPrice: number;
    }> = [];

    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const prod = item.productId
        ? await prisma.product.findUnique({ where: { id: item.productId }, include: { status: true } })
        : null;
      if (prod) {
        resolvedItems.push({
          id: await generateNextId(prisma, ID_PREFIXES.POS_ITEM),
          productId: prod.id,
          productName: item.name || prod.name,
          flavor: item.flavor || null,
          quantity: qty,
          unitPrice: Number(item.unitPrice) || prod.cashPrice,
        });

        const prevStock = prod.stock;
        const nextStock = Math.max(0, prevStock - qty);
        const nextStatusId = await resolveProductStockStatusId(nextStock, prod.lowStockLimit, prod.status.code);
        await prisma.product.update({ where: { id: prod.id }, data: { stock: nextStock, statusId: nextStatusId } });
        await prisma.stockLog.create({
          data: {
            id: await generateNextId(prisma, ID_PREFIXES.STOCK_LOG),
            productId: prod.id,
            previousStock: prevStock,
            change: -qty,
            newStock: nextStock,
            reason: "POS_SALE",
            note: `POS Invoice ${invoiceNumber}`,
            refId: invoiceNumber,
          },
        });
      }
    }

    const sale = await prisma.posSale.create({
      data: {
        id: posId,
        invoiceNumber,
        cashierId: session && session.role !== "PARTNER" ? session.id : null,
        customerName: customerName || null,
        customerPhone: customerPhone || null,
        city: city || "Colombo 03",
        orderSource: orderSource || "Walk-In Store",
        paymentMethod: paymentMethod || "Cash",
        paymentStatusId: payStatus.id,
        statusId: activeStatus.id,
        promoCodeId: promoId,
        subtotal: Number(subtotal) || 0,
        discountAmount: Number(discountAmount) || 0,
        totalAmount: Number(totalAmount) || 0,
        items: { create: resolvedItems },
      },
      include: { paymentStatus: true, status: true, items: true },
    });

    return NextResponse.json(sale, { status: 201 });
  } catch (err) {
    console.error("[POST /api/pos]", err);
    return NextResponse.json({ error: "Failed to save POS sale" }, { status: 500 });
  }
}
