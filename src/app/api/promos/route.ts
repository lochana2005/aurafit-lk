import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { getGeneralStatusByCode, parseJsonValue } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

// GET /api/promos
export async function GET() {
  try {
    const promos = await prisma.promoCode.findMany({
      include: {
        status: true,
        partner: {
          include: {
            status: true,
            payouts: { include: { status: true } },
          },
        },
        orders: {
          include: { orderStatus: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      promos.map((p) => ({
        ...p,
        isActive: p.status.code === "ACTIVE",
        partner: p.partner
          ? {
              ...p.partner,
              commissionTiers: parseJsonValue(p.partner.commissionTiers, []),
            }
          : null,
      }))
    );
  } catch (err) {
    console.error("[GET /api/promos]", err);
    return NextResponse.json({ error: "Failed to fetch promos" }, { status: 500 });
  }
}

// POST /api/promos â€” Validate a promo code OR create/save a new Promo + Partner
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Mode 1: Validate promo code at checkout / POS
    if (body.action === "validate") {
      const code = String(body.code || "").trim().toUpperCase();
      const subtotal = Number(body.subtotal || 0);
      if (!code) {
        return NextResponse.json({ valid: false, error: "Enter a promo code." }, { status: 400 });
      }

      const promo = await prisma.promoCode.findUnique({
        where: { code },
        include: { status: true, partner: { include: { status: true } } },
      });

      if (!promo || promo.status.code !== "ACTIVE") {
        return NextResponse.json({ valid: false, error: "Promo code not found or inactive." });
      }
      if (promo.expiresAt && promo.expiresAt < new Date()) {
        return NextResponse.json({ valid: false, error: "This promo code has expired." });
      }
      if (promo.partner && promo.partner.status.code !== "ACTIVE") {
        return NextResponse.json({ valid: false, error: "Partner affiliate is inactive." });
      }

      const isPctDiscount = promo.discountType.toUpperCase() === "PERCENTAGE";
      const discountAmount = isPctDiscount
        ? Math.round((subtotal * promo.discountValue) / 100)
        : Math.min(subtotal, promo.discountValue);

      const postDiscountTotal = Math.max(0, subtotal - discountAmount);
      const isPctCashback = promo.cashbackType.toUpperCase() === "PERCENTAGE";
      const cashbackAmount = isPctCashback
        ? Math.round((postDiscountTotal * promo.cashbackValue) / 100)
        : promo.cashbackValue;

      return NextResponse.json({
        valid: true,
        promo: {
          ...promo,
          discountType: isPctDiscount ? "percentage" : "fixed_lkr",
          cashbackType: isPctCashback ? "percentage" : "fixed_lkr",
        },
        discountAmount,
        cashbackAmount,
        discountLabel: isPctDiscount
          ? `${promo.discountValue}% OFF`
          : `Rs. ${promo.discountValue.toLocaleString()} OFF`,
      });
    }

    // Mode 2: Create or update Promo + Partner from Admin Panel
    const cleanCode = String(body.code || "").trim().toUpperCase();
    if (!cleanCode) {
      return NextResponse.json({ error: "Promo code is required" }, { status: 400 });
    }

    const activeStatus = await getGeneralStatusByCode(body.isActive === false ? "PAUSED" : "ACTIVE");

    let partnerId = body.partnerId || body.coachId || null;
    if (!partnerId && body.coachName) {
      const email =
        String(body.email || "").trim().toLowerCase() ||
        `${cleanCode.toLowerCase()}@partner.lironfit.lk`;
      const existingPartner = await prisma.partner.findUnique({ where: { email } });
      if (existingPartner) {
        partnerId = existingPartner.id;
      } else {
        const ptrId = await generateNextId(prisma, ID_PREFIXES.PARTNER);
        const createdPartner = await prisma.partner.create({
          data: {
            id: ptrId,
            name: String(body.coachName).trim(),
            gymOrBusiness: String(body.gymOrNotes || "Partner Gym"),
            email,
            phone: String(body.contactInfo || "+94"),
            password: hashPassword("Coach@2026"),
            isLevelSystemEnabled: Boolean(body.isLevelSystemEnabled),
            currentLevel: 1,
            commissionTiers: body.commissionTiers || [{ level: 1, salesTargetLkr: 0, cashbackValue: Number(body.cashbackValue || 5) }],
            statusId: activeStatus.id,
          },
        });
        partnerId = createdPartner.id;
      }
    }

    const existingPromo = await prisma.promoCode.findUnique({ where: { code: cleanCode } });
    const promo = existingPromo
      ? await prisma.promoCode.update({
          where: { id: existingPromo.id },
          data: {
            discountType: String(body.discountType || "PERCENTAGE").toUpperCase(),
            discountValue: Number(body.discountValue) || 0,
            cashbackType: String(body.cashbackType || "PERCENTAGE").toUpperCase(),
            cashbackValue: Number(body.cashbackValue) || 0,
            statusId: activeStatus.id,
            ...(partnerId ? { partnerId } : {}),
          },
          include: { status: true, partner: { include: { status: true } } },
        })
      : await prisma.promoCode.create({
          data: {
            id: await generateNextId(prisma, ID_PREFIXES.PROMO),
            code: cleanCode,
            partnerId,
            discountType: String(body.discountType || "PERCENTAGE").toUpperCase(),
            discountValue: Number(body.discountValue) || 0,
            cashbackType: String(body.cashbackType || "PERCENTAGE").toUpperCase(),
            cashbackValue: Number(body.cashbackValue) || 0,
            statusId: activeStatus.id,
          },
          include: { status: true, partner: { include: { status: true } } },
        });

    return NextResponse.json(promo, { status: 201 });
  } catch (err) {
    console.error("[POST /api/promos]", err);
    return NextResponse.json({ error: "Promo operation failed" }, { status: 500 });
  }
}

// PATCH /api/promos â€” Toggle status
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, statusCode } = body;
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const current = await prisma.promoCode.findUnique({ where: { id }, include: { status: true } });
    if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const nextCode = statusCode || (current.status.code === "ACTIVE" ? "PAUSED" : "ACTIVE");
    const nextSt = await getGeneralStatusByCode(nextCode);

    const updated = await prisma.promoCode.update({
      where: { id },
      data: { statusId: nextSt.id },
      include: { status: true, partner: true },
    });
    return NextResponse.json({ ...updated, isActive: updated.status.code === "ACTIVE" });
  } catch (err) {
    console.error("[PATCH /api/promos]", err);
    return NextResponse.json({ error: "Failed to update promo" }, { status: 500 });
  }
}

// DELETE /api/promos?id=...
export async function DELETE(req: NextRequest) {
  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    await prisma.promoCode.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/promos]", err);
    return NextResponse.json({ error: "Failed to delete promo" }, { status: 500 });
  }
}
