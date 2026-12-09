import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseJsonValue } from "@/lib/statusHelpers";

// GET /api/verify?code=AF-ON-8842
export async function GET(req: NextRequest) {
  try {
    const code = new URL(req.url).searchParams.get("code")?.trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Batch code is required" }, { status: 400 });
    }

    const batch = await prisma.batchCode.findUnique({
      where: { code },
      include: {
        status: true,
        product: { include: { brand: true, category: true } },
      },
    });

    if (!batch) {
      return NextResponse.json({ found: false, code }, { status: 404 });
    }

    const updated = await prisma.batchCode.update({
      where: { id: batch.id },
      data: {
        scanCount: { increment: 1 },
        lastScannedAt: new Date(),
      },
      include: {
        status: true,
        product: { include: { brand: true, category: true } },
      },
    });

    return NextResponse.json({
      found: true,
      batch: {
        ...updated,
        product: {
          ...updated.product,
          flavors: parseJsonValue<string[]>(updated.product.flavors, []),
        },
      },
    });
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      String((err as { digest?: string }).digest).startsWith("NEXT_PRERENDER")
    ) {
      throw err;
    }
    console.error("[GET /api/verify]", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
