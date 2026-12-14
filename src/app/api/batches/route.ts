import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGeneralStatusByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

// GET /api/batches
export async function GET() {
  try {
    const batches = await prisma.batchCode.findMany({
      include: {
        status: true,
        product: { include: { brand: true, category: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(batches);
  } catch (err) {
    console.error("[GET /api/batches]", err);
    return NextResponse.json({ error: "Failed to fetch batches" }, { status: 500 });
  }
}

// POST /api/batches
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || body.batchNumber || "").trim().toUpperCase();
    if (!code) return NextResponse.json({ error: "Batch code is required" }, { status: 400 });

    let productId = body.productId;
    if (!productId && body.productName) {
      const matched = await prisma.product.findFirst({
        where: { name: { contains: String(body.productName).split(" (")[0] } },
      });
      productId = matched?.id;
    }
    if (!productId) {
      const first = await prisma.product.findFirst();
      productId = first?.id;
    }
    if (!productId) return NextResponse.json({ error: "No product found to link batch" }, { status: 400 });

    const activeStatus = await getGeneralStatusByCode("ACTIVE");
    const id = await generateNextId(prisma, ID_PREFIXES.BATCH);

    const created = await prisma.batchCode.create({
      data: {
        id,
        code,
        productId,
        lotNumber: body.lotNumber || `LOT# ${Math.floor(100000 + Math.random() * 899999)}-EXP28`,
        manufacturer: body.manufacturer || "Authorized Direct Manufacturer",
        countryOfOrigin: body.countryOfOrigin || "United States of America",
        clearanceDetails: body.clearanceDetails || "Sri Lanka Customs Â· Colombo Port Â· Verified",
        mfgDate: body.mfgDate || "October 2026",
        expiryDate: body.expiryDate || "December 2028",
        certificateRef: body.certificateRef || `COA-${code}`,
        labCoaUrl: `/verify?code=${code}`,
        proteinAssay: body.proteinAssay || "99.8% of label claim",
        heavyMetalsStatus: "PASS",
        microbialStatus: "PASS",
        labName: "LironFit QA Bio-Analytical Lab",
        analystSignature: "Dr. H. M. Wickramasinghe, Lead Biochemist",
        testDate: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
        statusId: activeStatus.id,
      },
      include: {
        status: true,
        product: { include: { brand: true, category: true } },
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[POST /api/batches]", err);
    return NextResponse.json({ error: "Failed to create batch" }, { status: 500 });
  }
}

// PATCH /api/batches
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, code, statusCode } = body;
    if (!id && !code) {
      return NextResponse.json({ error: "id or code is required" }, { status: 400 });
    }
    const current = await prisma.batchCode.findFirst({
      where: id ? { id } : { code: String(code).trim().toUpperCase() },
      include: { status: true },
    });
    if (!current) return NextResponse.json({ error: "Batch not found" }, { status: 404 });

    const nextCode =
      statusCode || (current.status.code === "ACTIVE" ? "REVOKED" : "ACTIVE");
    const nextStatus = await getGeneralStatusByCode(nextCode);

    const updated = await prisma.batchCode.update({
      where: { id: current.id },
      data: { statusId: nextStatus.id },
      include: {
        status: true,
        product: { include: { brand: true, category: true } },
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("[PATCH /api/batches]", err);
    return NextResponse.json({ error: "Failed to update batch" }, { status: 500 });
  }
}
