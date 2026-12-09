import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import {
  getOrderStatusByCode,
  getPaymentStatusByCode,
  resolveProductStockStatusId,
} from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

// GET /api/orders?orderNumber=...&email=...&status=...
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("orderNumber");
    const email = searchParams.get("email");
    const statusCode = searchParams.get("status");
    const myOrders = searchParams.get("myOrders") === "true";

    const where: Record<string, unknown> = {};
    if (myOrders) {
      const session = await getServerSession();
      if (!session) return NextResponse.json([]);
      where.OR = [
        { userId: session.id },
        { customerEmail: session.email.trim().toLowerCase() },
      ];
    }
    if (orderNumber) where.orderNumber = orderNumber.trim().toUpperCase();
    if (email) where.customerEmail = email.trim().toLowerCase();
    if (statusCode) where.orderStatus = { code: statusCode };

    const orders = await prisma.order.findMany({
      where,
      include: {
        orderStatus: true,
        paymentStatus: true,
        promoCode: { include: { partner: true } },
        items: { include: { product: true } },
        statusHistory: {
          include: { fromStatus: true, toStatus: true },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(orders);
  } catch (err) {
    console.error("[GET /api/orders]", err);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

// POST /api/orders
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const session = await getServerSession();

    const {
      customerName,
      customerPhone,
      customerEmail,
      deliveryAddress,
      city,
      district,
      postalCode,
      deliveryNote,
      paymentMethod,
      promoCode,
      subtotal,
      deliveryFee,
      discountAmount,
      cashbackEarned,
      totalAmount,
      items,
    } = body;

    if (!customerName?.trim() || !customerPhone?.trim() || !deliveryAddress?.trim()) {
      return NextResponse.json(
        { error: "Customer name, phone, and delivery address are required" },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Order items are required" }, { status: 400 });
    }

    const normalizedMethod = String(paymentMethod || "CARD").toUpperCase();
    const payCode =
      normalizedMethod === "COD"
        ? "PENDING"
        : normalizedMethod === "KOKO_3X" || normalizedMethod === "KOKO"
        ? "KOKO_INSTALLMENT_ACTIVE"
        : "PAID";

    const [orderPlacedStatus, paymentStatus] = await Promise.all([
      getOrderStatusByCode("ORDER_PLACED"),
      getPaymentStatusByCode(payCode),
    ]);

    let matchedPromoId: string | null = null;
    if (promoCode?.trim()) {
      const foundPromo = await prisma.promoCode.findUnique({
        where: { code: String(promoCode).trim().toUpperCase() },
      });
      if (foundPromo) matchedPromoId = foundPromo.id;
    }

    const orderId = await generateNextId(prisma, ID_PREFIXES.ORDER);
    const orderNumber = body.orderNumber || orderId;

    // Resolve products in DB so foreign keys are valid
    const resolvedItems: Array<{
      id: string;
      productId: string;
      productName: string;
      flavor: string | null;
      weight: string | null;
      quantity: number;
      unitPrice: number;
      batchCode: string | null;
    }> = [];

    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      let prod = item.productId
        ? await prisma.product.findFirst({
            where: { OR: [{ id: item.productId }, { slug: item.productId }] },
            include: { status: true },
          })
        : null;
      if (!prod && item.productName) {
        prod = await prisma.product.findFirst({
          where: { name: { contains: String(item.productName).split(" (")[0] } },
          include: { status: true },
        });
      }
      if (!prod) {
        prod = await prisma.product.findFirst({ include: { status: true } });
      }
      if (!prod) continue;

      resolvedItems.push({
        id: await generateNextId(prisma, ID_PREFIXES.ORDER_ITEM),
        productId: prod.id,
        productName: item.productName || prod.name,
        flavor: item.flavor || null,
        weight: item.weight || prod.weight,
        quantity: qty,
        unitPrice: Number(item.unitPrice) || prod.cashPrice,
        batchCode: item.batchCode || "AF-QR-VERIFIED",
      });

      // Deduct stock + auto-sync status + StockLog
      const prevStock = prod.stock;
      const nextStock = Math.max(0, prevStock - qty);
      const nextStatusId = await resolveProductStockStatusId(
        nextStock,
        prod.lowStockLimit,
        prod.status.code
      );
      await prisma.product.update({
        where: { id: prod.id },
        data: { stock: nextStock, statusId: nextStatusId },
      });
      await prisma.stockLog.create({
        data: {
          id: await generateNextId(prisma, ID_PREFIXES.STOCK_LOG),
          productId: prod.id,
          previousStock: prevStock,
          change: -qty,
          newStock: nextStock,
          reason: "ORDER_FULFILLMENT",
          note: `Order ${orderNumber}`,
          refId: orderNumber,
        },
      });
    }

    if (matchedPromoId) {
      await prisma.promoCode.update({
        where: { id: matchedPromoId },
        data: { usageCount: { increment: 1 } },
      });
    }

    const historyId = await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY);
    const order = await prisma.order.create({
      data: {
        id: orderId,
        orderNumber,
        userId: session && session.role !== "PARTNER" ? session.id : null,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail ? String(customerEmail).trim().toLowerCase() : null,
        deliveryAddress: deliveryAddress.trim(),
        city: city || "Colombo",
        district: district || "Colombo",
        postalCode: postalCode || "",
        deliveryNote: deliveryNote || null,
        paymentMethod: normalizedMethod === "KOKO" ? "KOKO_3X" : normalizedMethod,
        paymentStatusId: paymentStatus.id,
        orderStatusId: orderPlacedStatus.id,
        courierName: "PromptX Courier",
        estimatedArrival: "Within 24–48 Hours",
        promoCodeId: matchedPromoId,
        subtotal: Number(subtotal) || 0,
        deliveryFee: Number(deliveryFee) || 0,
        discountAmount: Number(discountAmount) || 0,
        cashbackEarned: Number(cashbackEarned) || 0,
        totalAmount: Number(totalAmount) || 0,
        items: { create: resolvedItems },
        statusHistory: {
          create: [
            {
              id: historyId,
              toStatusId: orderPlacedStatus.id,
              note: `Order placed via ${normalizedMethod}.`,
              location: "Colombo 03 Flagship Vault",
              updatedBy: customerEmail || "Customer Checkout",
            },
          ],
        },
      },
      include: {
        orderStatus: true,
        paymentStatus: true,
        promoCode: { include: { partner: true } },
        items: { include: { product: true } },
        statusHistory: {
          include: { fromStatus: true, toStatus: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders]", err);
    return NextResponse.json({ error: "Failed to place order" }, { status: 500 });
  }
}
