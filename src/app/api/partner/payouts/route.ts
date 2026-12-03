import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPayoutStatusByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

// GET /api/partner/payouts
export async function GET(req: NextRequest) {
  try {
    const partnerId = new URL(req.url).searchParams.get("partnerId");
    const payouts = await prisma.cashbackPayout.findMany({
      where: partnerId ? { partnerId } : {},
      include: { partner: true, status: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(payouts);
  } catch (err) {
    console.error("[GET /api/partner/payouts]", err);
    return NextResponse.json({ error: "Failed to fetch payouts" }, { status: 500 });
  }
}

// POST /api/partner/payouts
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { partnerId, amount, referenceNo, note, statusCode } = body;
    if (!partnerId || !amount || Number(amount) <= 0) {
      return NextResponse.json({ error: "partnerId and valid amount required" }, { status: 400 });
    }

    const stCode = statusCode || "PENDING";
    const status = await getPayoutStatusByCode(stCode);
    const payoutId = await generateNextId(prisma, ID_PREFIXES.PAYOUT);

    const created = await prisma.cashbackPayout.create({
      data: {
        id: payoutId,
        payoutRef: payoutId,
        partnerId,
        amount: Math.round(Number(amount)),
        referenceNo: referenceNo || null,
        statusId: status.id,
        note: note || null,
        paidAt: stCode === "PAID" ? new Date() : null,
      },
      include: { status: true, partner: true },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[POST /api/partner/payouts]", err);
    return NextResponse.json({ error: "Failed to record payout" }, { status: 500 });
  }
}

// PATCH /api/partner/payouts
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, statusCode, referenceNo, note } = body;
    if (!id || !statusCode) {
      return NextResponse.json({ error: "id and statusCode required" }, { status: 400 });
    }
    const status = await getPayoutStatusByCode(statusCode);
    const updated = await prisma.cashbackPayout.update({
      where: { id },
      data: {
        statusId: status.id,
        ...(referenceNo !== undefined ? { referenceNo } : {}),
        ...(note !== undefined ? { note } : {}),
        ...(statusCode === "PAID" ? { paidAt: new Date() } : {}),
      },
      include: { status: true, partner: true },
    });
    return NextResponse.json(updated);
  } catch (err) {
    console.error("[PATCH /api/partner/payouts]", err);
    return NextResponse.json({ error: "Failed to update payout" }, { status: 500 });
  }
}
