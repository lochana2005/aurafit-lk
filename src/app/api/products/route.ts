import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// ── Helpers ────────────────────────────────────────────────────────────────
function toSlug(str: string) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

// ── GET /api/products ──────────────────────────────────────────────────────
// Supports: ?category=Whey+Protein  ?brand=Dymatize  ?goal=Muscle+Gain
//           ?q=gold  ?includeInactive=true
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category       = searchParams.get("category");
    const brand          = searchParams.get("brand");
    const goal           = searchParams.get("goal");
    const q              = searchParams.get("q");
    const includeInactive = searchParams.get("includeInactive") === "true";

    const where: Record<string, unknown> = {};
    if (!includeInactive) where.isActive = true;

    if (category) where.category = { name: category };
    if (brand)    where.brand    = { name: brand };
    if (goal)     where.trainingGoal = goal;

    if (q) {
      where.OR = [
        { name:  { contains: q } },
        { sku:   { contains: q } },
        { brand: { name: { contains: q } } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: { category: true, brand: true },
      orderBy: { createdAt: "desc" },
    });

    // Normalize flavors / galleryImages from JSON strings → arrays
    const normalized = products.map((p) => ({
      ...p,
      flavors:      parseJson(p.flavors, []),
      galleryImages:parseJson(p.galleryImages, []),
    }));

    return NextResponse.json(normalized);
  } catch (err) {
    console.error("[GET /api/products]", err);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

// ── POST /api/products ─────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name, categoryId, brandId, trainingGoal, weight, servings,
      flavors, costPrice, cashPrice, originalPrice, stock,
      lowStockLimit, highlightTag, coverImage, galleryImages,
      description, sku: inputSku, barcode,
    } = body;

    if (!name?.trim())    return NextResponse.json({ error: "name is required" },       { status: 400 });
    if (!categoryId)      return NextResponse.json({ error: "categoryId is required" }, { status: 400 });
    if (!brandId)         return NextResponse.json({ error: "brandId is required" },    { status: 400 });
    if (cashPrice == null) return NextResponse.json({ error: "cashPrice is required" }, { status: 400 });

    const slug = toSlug(name.trim());
    const sku  = (inputSku?.trim()) || `AF-${Date.now()}`;

    const product = await prisma.product.create({
      data: {
        slug,
        name:         name.trim(),
        sku,
        barcode:      barcode ?? null,
        categoryId,
        brandId,
        trainingGoal: trainingGoal ?? "Muscle Gain",
        weight:       weight ?? "1kg",
        servings:     servings ?? 30,
        flavors:      JSON.stringify(Array.isArray(flavors) ? flavors : ["Unflavored"]),
        costPrice:    Number(costPrice) || 0,
        cashPrice:    Number(cashPrice),
        originalPrice:originalPrice ? Number(originalPrice) : null,
        stock:        Number(stock) || 0,
        lowStockLimit:Number(lowStockLimit) || 5,
        highlightTag: highlightTag ?? null,
        coverImage:   coverImage ?? "",
        galleryImages:JSON.stringify(Array.isArray(galleryImages) ? galleryImages : []),
        description:  description ?? null,
        isActive:     true,
      },
      include: { category: true, brand: true },
    });

    // Initial stock log
    if (Number(stock) > 0) {
      await prisma.stockLog.create({
        data: {
          productId: product.id,
          change:    Number(stock),
          reason:    "INITIAL_STOCK",
        },
      });
    }

    return NextResponse.json({
      ...product,
      flavors:      parseJson(product.flavors, []),
      galleryImages:parseJson(product.galleryImages, []),
    }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/products]", err);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}

// ── Utility ────────────────────────────────────────────────────────────────
function parseJson(val: unknown, fallback: unknown) {
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return fallback; }
  }
  return val ?? fallback;
}
