import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function parseJson(val: unknown, fallback: unknown) {
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return fallback; }
  }
  return val ?? fallback;
}

type RouteContext = { params: Promise<{ id: string }> };

// ── GET /api/products/[id] ─────────────────────────────────────────────────
export async function GET(_req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true, brand: true, stockLogs: { orderBy: { createdAt: "desc" }, take: 20 } },
    });
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      ...product,
      flavors:      parseJson(product.flavors, []),
      galleryImages:parseJson(product.galleryImages, []),
    });
  } catch (err) {
    console.error("[GET /api/products/[id]]", err);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

// ── PATCH /api/products/[id] ───────────────────────────────────────────────
// Accepts any subset of product fields + optional stockDelta + stockNote
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const body = await req.json();

    const { stockDelta, stockNote, flavors, galleryImages, ...rest } = body;

    // Build the data object — only include fields that were actually sent
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = { ...rest };

    if (flavors !== undefined)
      data.flavors = JSON.stringify(Array.isArray(flavors) ? flavors : flavors);
    if (galleryImages !== undefined)
      data.galleryImages = JSON.stringify(Array.isArray(galleryImages) ? galleryImages : galleryImages);

    if (stockDelta !== undefined && stockDelta !== 0) {
      const current = await prisma.product.findUnique({ where: { id }, select: { stock: true } });
      if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });
      data.stock = current.stock + Number(stockDelta);

      await prisma.stockLog.create({
        data: {
          productId: id,
          change:    Number(stockDelta),
          reason:    stockNote ?? (Number(stockDelta) > 0 ? "RESTOCK" : "ADJUSTMENT"),
        },
      });
    }

    const updated = await prisma.product.update({
      where:   { id },
      data,
      include: { category: true, brand: true },
    });

    return NextResponse.json({
      ...updated,
      flavors:      parseJson(updated.flavors, []),
      galleryImages:parseJson(updated.galleryImages, []),
    });
  } catch (err) {
    console.error("[PATCH /api/products/[id]]", err);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

// ── DELETE /api/products/[id] ──────────────────────────────────────────────
// Soft delete: sets isActive = false
export async function DELETE(_req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    await prisma.product.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/products/[id]]", err);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
