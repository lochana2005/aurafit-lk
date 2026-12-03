import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrderStatusByCode, getPaymentStatusByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/orders/[id] — Lookup by order id, orderNumber, or waybillNumber
export async function GET(_req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const clean = decodeURIComponent(id).trim();
    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { id: clean },
          { orderNumber: clean.toUpperCase() },
          { waybillNumber: clean.toUpperCase() },
        ],
      },
      include: {
        orderStatus: true,
        paymentStatus: true,
        promoCode: { include: { partner: true } },
        items: { include: { product: { include: { brand: true, category: true } } } },
        statusHistory: {
          include: { fromStatus: true, toStatus: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json(order);
  } catch (err) {
    console.error("[GET /api/orders/[id]]", err);
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

// PATCH /api/orders/[id] — Update dispatch, status (+ insert OrderStatusHistory), paymentStatus, or item packing
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const clean = decodeURIComponent(id).trim();
    const body = await req.json();

    const current = await prisma.order.findFirst({
      where: { OR: [{ id: clean }, { orderNumber: clean.toUpperCase() }] },
      include: { orderStatus: true },
    });
    if (!current) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    if (body.courierName !== undefined) data.courierName = body.courierName;
    if (body.waybillNumber !== undefined) data.waybillNumber = body.waybillNumber;
    if (body.courierNotes !== undefined) data.courierNotes = body.courierNotes;
    if (body.estimatedArrival !== undefined) data.estimatedArrival = body.estimatedArrival;

    if (body.paymentStatusCode) {
      const pSt = await getPaymentStatusByCode(String(body.paymentStatusCode));
      data.paymentStatusId = pSt.id;
    }

    if (body.packItemId !== undefined) {
      await prisma.orderItem.update({
        where: { id: String(body.packItemId) },
        data: { isPacked: Boolean(body.isPacked) },
      });
    }

    let nextOrderStatusId: string | null = null;
    if (body.orderStatusCode) {
      const oSt = await getOrderStatusByCode(String(body.orderStatusCode));
      nextOrderStatusId = oSt.id;
      data.orderStatusId = oSt.id;
    }

    const updated = await prisma.order.update({
      where: { id: current.id },
      data,
    });

    if (nextOrderStatusId && nextOrderStatusId !== current.orderStatusId) {
      await prisma.orderStatusHistory.create({
        data: {
          id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
          orderId: current.id,
          fromStatusId: current.orderStatusId,
          toStatusId: nextOrderStatusId,
          note: body.note || `Updated to ${body.orderStatusCode}`,
          location: body.location || "Colombo 03 Dispatch Hub",
          updatedBy: body.updatedBy || "admin@aurafit.lk",
        },
      });
    }

    const fullOrder = await prisma.order.findUnique({
      where: { id: updated.id },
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

    return NextResponse.json(fullOrder);
  } catch (err) {
    console.error("[PATCH /api/orders/[id]]", err);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
