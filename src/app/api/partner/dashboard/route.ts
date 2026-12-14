import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession, hashPassword, verifyPassword } from "@/lib/auth";
import { parseJsonValue } from "@/lib/statusHelpers";

async function resolvePartner(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const demo = searchParams.get("demo");
  if (demo === "rohan") {
    return prisma.partner.findUnique({
      where: { email: "rohan@fitstudio.lk" },
      include: { status: true, promoCodes: { include: { status: true } }, payouts: { include: { status: true }, orderBy: { createdAt: "desc" } } },
    });
  }
  if (demo === "kasun") {
    return prisma.partner.findUnique({
      where: { email: "coach@lironfit.lk" },
      include: { status: true, promoCodes: { include: { status: true } }, payouts: { include: { status: true }, orderBy: { createdAt: "desc" } } },
    });
  }

  const session = await getServerSession();
  if (session && session.role === "PARTNER") {
    return prisma.partner.findUnique({
      where: { id: session.id },
      include: { status: true, promoCodes: { include: { status: true } }, payouts: { include: { status: true }, orderBy: { createdAt: "desc" } } },
    });
  }

  return prisma.partner.findUnique({
    where: { email: "coach@lironfit.lk" },
    include: { status: true, promoCodes: { include: { status: true } }, payouts: { include: { status: true }, orderBy: { createdAt: "desc" } } },
  });
}

// GET /api/partner/dashboard?demo=kasun|rohan
export async function GET(req: NextRequest) {
  try {
    const partner = await resolvePartner(req);
    if (!partner) {
      return NextResponse.json({ error: "Partner not found" }, { status: 404 });
    }

    const promoIds = partner.promoCodes.map((p) => p.id);
    const promoCodesList = partner.promoCodes.map((p) => p.code);

    const referralOrders = await prisma.order.findMany({
      where: {
        promoCodeId: { in: promoIds },
        orderStatus: { code: { not: "CANCELLED" } },
      },
      include: {
        orderStatus: true,
        paymentStatus: true,
        items: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const tickets = await prisma.contactMessage.findMany({
      where: {
        isPartnerTicket: true,
        OR: [
          { promoCode: { in: promoCodesList } },
          { email: partner.email },
        ],
      },
      include: { status: true },
      orderBy: { createdAt: "desc" },
    });

    const totalReferralSalesLkr = referralOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalEarnedLkr = referralOrders.reduce((s, o) => s + o.cashbackEarned, 0);
    const totalPaidOutLkr = partner.payouts
      .filter((p) => p.status.code === "PAID")
      .reduce((s, p) => s + p.amount, 0);
    const pendingPayableLkr = Math.max(0, totalEarnedLkr - totalPaidOutLkr);

    return NextResponse.json({
      partner: {
        ...partner,
        commissionTiers: parseJsonValue(partner.commissionTiers, []),
      },
      orders: referralOrders,
      payouts: partner.payouts,
      tickets,
      metrics: {
        totalReferralSalesLkr,
        totalEarnedLkr,
        totalPaidOutLkr,
        pendingPayableLkr,
      },
    });
  } catch (err) {
    console.error("[GET /api/partner/dashboard]", err);
    return NextResponse.json({ error: "Failed to load partner dashboard" }, { status: 500 });
  }
}

// PATCH /api/partner/dashboard â€” Update bank details, phone, gymOrBusiness, or password
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { partnerId, bankName, accountName, accountNumber, branch, phone, gymOrBusiness, currentPassword, newPassword } = body;
    if (!partnerId) {
      return NextResponse.json({ error: "partnerId is required" }, { status: 400 });
    }

    const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
    if (!partner) return NextResponse.json({ error: "Partner not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    if (bankName !== undefined) data.bankName = bankName;
    if (accountName !== undefined) data.accountName = accountName;
    if (accountNumber !== undefined) data.accountNumber = accountNumber;
    if (branch !== undefined) data.branch = branch;
    if (phone !== undefined) data.phone = phone;
    if (gymOrBusiness !== undefined) data.gymOrBusiness = gymOrBusiness;

    if (newPassword) {
      if (currentPassword && !verifyPassword(String(currentPassword), partner.password)) {
        return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
      }
      data.password = hashPassword(String(newPassword));
    }

    const updated = await prisma.partner.update({
      where: { id: partnerId },
      data,
      include: { status: true },
    });

    return NextResponse.json({
      partner: {
        ...updated,
        commissionTiers: parseJsonValue(updated.commissionTiers, []),
      },
    });
  } catch (err) {
    console.error("[PATCH /api/partner/dashboard]", err);
    return NextResponse.json({ error: "Failed to update partner settings" }, { status: 500 });
  }
}
