import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrderStatusByCode, getPaymentStatusByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";
import { sendOrderCancelledEmail, sendOrderStatusEmail } from "@/lib/mailer";
import {
  buildOrderCancelledWhatsApp,
  buildOrderDispatchedWhatsApp,
  sendWhatsAppNotification,
} from "@/lib/whatsapp";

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
    if (body.trackingNumber !== undefined) {
      data.trackingNumber = body.trackingNumber;
      if (body.waybillNumber === undefined) {
        data.waybillNumber = body.trackingNumber;
      }
    }
    if (body.cancelReason !== undefined) data.cancelReason = body.cancelReason;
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
    let nextOrderStatusLabel = current.orderStatus.label;
    let nextOrderStatusCode = current.orderStatus.code;
    if (body.orderStatusCode) {
      const oSt = await getOrderStatusByCode(String(body.orderStatusCode));
      nextOrderStatusId = oSt.id;
      nextOrderStatusLabel = oSt.label;
      nextOrderStatusCode = oSt.code;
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
          location: body.location || "Islandwide Express Dispatch",
          updatedBy: body.updatedBy || "admin@aurafit.lk",
        },
      });

      const trackingNum = updated.trackingNumber || updated.waybillNumber;
      const statusUpper = nextOrderStatusCode.toUpperCase();

      if (statusUpper === "CANCELLED") {
        if (current.customerEmail) {
          void sendOrderCancelledEmail({
            to: current.customerEmail,
            customerName: current.customerName,
            orderNumber: current.orderNumber,
            cancelReason: updated.cancelReason,
            totalLkr: updated.totalAmount,
          });
        }
        await sendWhatsAppNotification(
          current.customerPhone,
          buildOrderCancelledWhatsApp({
            customerName: current.customerName,
            orderNumber: current.orderNumber,
            cancelReason: updated.cancelReason,
          }),
          "ORDER_CANCELLED"
        );
      } else {
        if (current.customerEmail) {
          void sendOrderStatusEmail({
            to: current.customerEmail,
            name: current.customerName,
            orderNumber: current.orderNumber,
            statusCode: nextOrderStatusCode,
            statusLabel: nextOrderStatusLabel,
            courierName: updated.courierName,
            waybillNumber: trackingNum,
          });
        }
        if (
          statusUpper.includes("COURIER") ||
          statusUpper.includes("DISPATCH") ||
          statusUpper.includes("SHIP") ||
          statusUpper.includes("TRANSIT") ||
          statusUpper === "DELIVERED"
        ) {
          await sendWhatsAppNotification(
            current.customerPhone,
            buildOrderDispatchedWhatsApp({
              customerName: current.customerName,
              orderNumber: current.orderNumber,
              courierName: updated.courierName || "Islandwide Express Courier",
              trackingNumber: trackingNum || "Pending",
            }),
            "ORDER_DISPATCHED"
          );
        }
      }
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
