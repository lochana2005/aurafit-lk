import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getGeneralStatusByCode,
  parseJsonValue,
  resolveProductStockStatusId,
} from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/products/[id] (supports id or slug)
export async function GET(_req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const product = await prisma.product.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        category: true,
        brand: true,
        status: true,
        stockLogs: { orderBy: { createdAt: "desc" }, take: 20 },
        batchCodes: { include: { status: true }, orderBy: { createdAt: "desc" } },
      },
    });
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      ...product,
      flavors: parseJsonValue<string[]>(product.flavors, []),
      keyHighlights: parseJsonValue<string[]>(product.keyHighlights, []),
      galleryImages: parseJsonValue<string[]>(product.galleryImages, []),
      isActive: ["ACTIVE", "LOW_STOCK"].includes(product.status.code),
    });
  } catch (err) {
    console.error("[GET /api/products/[id]]", err);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

// PATCH /api/products/[id] — Auto-syncs Product.statusId whenever stock changes!
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const body = await req.json();
    const current = await prisma.product.findUnique({
      where: { id },
      include: { status: true },
    });
    if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const {
      stockDelta,
      stockNote,
      stockReason,
      statusCode,
      isActive,
      stock,
      lowStockLimit,
      flavors,
      keyHighlights,
      galleryImages,
      costPrice,
      cashPrice,
      originalPrice,
      servings,
      discountValue,
      ...rest
    } = body;

    const data: Record<string, unknown> = { ...rest };

    if (flavors !== undefined) data.flavors = flavors;
    if (keyHighlights !== undefined) data.keyHighlights = keyHighlights;
    if (galleryImages !== undefined) data.galleryImages = galleryImages;
    if (costPrice !== undefined) data.costPrice = Number(costPrice);
    if (cashPrice !== undefined) data.cashPrice = Number(cashPrice);
    if (originalPrice !== undefined) {
      data.originalPrice = originalPrice === null ? null : Number(originalPrice);
    }
    if (servings !== undefined) data.servings = Number(servings);
    if (discountValue !== undefined) data.discountValue = Number(discountValue);

    const newLowLimit =
      lowStockLimit !== undefined ? Math.max(1, Number(lowStockLimit)) : current.lowStockLimit;
    if (lowStockLimit !== undefined) data.lowStockLimit = newLowLimit;

    // Handle explicit stock change or delta
    let targetStock = current.stock;
    let deltaChange = 0;

    if (stockDelta !== undefined && Number(stockDelta) !== 0) {
      deltaChange = Number(stockDelta);
      targetStock = Math.max(0, current.stock + deltaChange);
      data.stock = targetStock;
    } else if (stock !== undefined && Number(stock) !== current.stock) {
      targetStock = Math.max(0, Number(stock));
      deltaChange = targetStock - current.stock;
      data.stock = targetStock;
    }

    if (deltaChange !== 0) {
      await prisma.stockLog.create({
        data: {
          id: await generateNextId(prisma, ID_PREFIXES.STOCK_LOG),
          productId: id,
          previousStock: current.stock,
          change: deltaChange,
          newStock: targetStock,
          reason: stockReason || (deltaChange > 0 ? "RESTOCK" : "MANUAL_ADJUSTMENT"),
          note: stockNote || null,
        },
      });
    }

    if (statusCode) {
      const explicitStatus = await getGeneralStatusByCode(statusCode);
      if (statusCode === "ACTIVE") {
        data.statusId = await resolveProductStockStatusId(targetStock, newLowLimit, null);
      } else {
        data.statusId = explicitStatus.id;
      }
    } else if (isActive !== undefined) {
      if (isActive) {
        data.statusId = await resolveProductStockStatusId(targetStock, newLowLimit, null);
      } else {
        const inactiveSt = await getGeneralStatusByCode("INACTIVE");
        data.statusId = inactiveSt.id;
      }
    } else if (deltaChange !== 0 || lowStockLimit !== undefined) {
      data.statusId = await resolveProductStockStatusId(
        targetStock,
        newLowLimit,
        current.status.code
      );
    }

    const updated = await prisma.product.update({
      where: { id },
      data,
      include: { category: true, brand: true, status: true },
    });

    return NextResponse.json({
      ...updated,
      flavors: parseJsonValue<string[]>(updated.flavors, []),
      keyHighlights: parseJsonValue<string[]>(updated.keyHighlights, []),
      galleryImages: parseJsonValue<string[]>(updated.galleryImages, []),
      isActive: ["ACTIVE", "LOW_STOCK"].includes(updated.status.code),
    });
  } catch (err) {
    console.error("[PATCH /api/products/[id]]", err);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

// DELETE /api/products/[id] — Sets status to ARCHIVED
export async function DELETE(_req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const archived = await getGeneralStatusByCode("ARCHIVED");
    await prisma.product.update({
      where: { id },
      data: { statusId: archived.id },
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/products/[id]]", err);
    return NextResponse.json({ error: "Failed to archive product" }, { status: 500 });
  }
}
