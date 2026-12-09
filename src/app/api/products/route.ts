import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getGeneralStatusByCode,
  parseJsonValue,
  resolveProductStockStatusId,
} from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

function toSlug(str: string) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

// GET /api/products
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const brand = searchParams.get("brand");
    const goal = searchParams.get("goal");
    const q = searchParams.get("q");
    const statusCode = searchParams.get("status");
    const includeInactive = searchParams.get("includeInactive") === "true";
    const full = searchParams.get("full") === "true";

    const where: Record<string, unknown> = {};
    if (statusCode) {
      where.status = { code: statusCode };
    } else if (!includeInactive) {
      where.status = {
        code: { in: ["ACTIVE", "LOW_STOCK", "OUT_OF_STOCK"] },
      };
    } else {
      where.status = { code: { not: "ARCHIVED" } };
    }

    if (category) where.category = { name: category };
    if (brand) where.brand = { name: brand };
    if (goal) where.trainingGoal = goal;

    if (q) {
      where.OR = [
        { name: { contains: q } },
        { sku: { contains: q } },
        { barcode: { contains: q } },
        { brand: { name: { contains: q } } },
      ];
    }

    if (full) {
      const products = await prisma.product.findMany({
        where,
        include: {
          category: true,
          brand: true,
          status: true,
          stockLogs: { orderBy: { createdAt: "desc" }, take: 10 },
        },
        orderBy: { createdAt: "desc" },
      });

      const normalized = products.map((p) => ({
        ...p,
        flavors: parseJsonValue<string[]>(p.flavors, []),
        keyHighlights: parseJsonValue<string[]>(p.keyHighlights, []),
        galleryImages: parseJsonValue<string[]>(p.galleryImages, []),
        isActive: ["ACTIVE", "LOW_STOCK"].includes(p.status.code),
      }));

      return NextResponse.json(normalized);
    }

    const products = await prisma.product.findMany({
      where,
      select: {
        id: true,
        slug: true,
        name: true,
        sku: true,
        category: true,
        brand: true,
        trainingGoal: true,
        weight: true,
        servings: true,
        flavors: true,
        costPrice: true,
        cashPrice: true,
        originalPrice: true,
        stock: true,
        lowStockLimit: true,
        status: true,
        highlightTag: true,
        coverImage: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const normalized = products.map((p) => ({
      ...p,
      flavors: parseJsonValue<string[]>(p.flavors, []),
      isActive: ["ACTIVE", "LOW_STOCK"].includes(p.status.code),
    }));

    return NextResponse.json(normalized);
  } catch (err) {
    console.error("[GET /api/products]", err);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

// POST /api/products
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name,
      categoryId,
      brandId,
      customBrandName,
      trainingGoal,
      weight,
      servings,
      flavors,
      costPrice,
      cashPrice,
      originalPrice,
      discountType,
      discountValue,
      stock,
      lowStockLimit,
      statusCode,
      highlightTag,
      keyHighlights,
      coverImage,
      galleryImages,
      description,
      sku: inputSku,
      barcode,
    } = body;

    if (!name?.trim()) return NextResponse.json({ error: "name is required" }, { status: 400 });
    if (!categoryId) return NextResponse.json({ error: "categoryId is required" }, { status: 400 });
    if (cashPrice == null) return NextResponse.json({ error: "cashPrice is required" }, { status: 400 });

    let resolvedBrandId = brandId;
    if (!resolvedBrandId && customBrandName?.trim()) {
      const activeSt = await getGeneralStatusByCode("ACTIVE");
      const slug = toSlug(customBrandName.trim());
      let br = await prisma.brand.findUnique({ where: { slug } });
      if (!br) {
        br = await prisma.brand.create({
          data: {
            id: await generateNextId(prisma, ID_PREFIXES.BRAND),
            name: customBrandName.trim(),
            slug,
            originCountry: "Global Import",
            statusId: activeSt.id,
          },
        });
      }
      resolvedBrandId = br.id;
    }
    if (!resolvedBrandId) return NextResponse.json({ error: "brandId is required" }, { status: 400 });

    const baseSlug = toSlug(name.trim());
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const productId = await generateNextId(prisma, ID_PREFIXES.PRODUCT);
    const sku = inputSku?.trim() || productId;

    const stockQty = Math.max(0, Number(stock) || 0);
    const lowLimit = Math.max(1, Number(lowStockLimit) || 5);
    const statusId = await resolveProductStockStatusId(stockQty, lowLimit, statusCode || null);

    const product = await prisma.product.create({
      data: {
        id: productId,
        slug,
        name: name.trim(),
        sku,
        barcode: barcode?.trim() || null,
        categoryId,
        brandId: resolvedBrandId,
        trainingGoal: trainingGoal || "Muscle Gain",
        weight: weight || "1kg",
        servings: Number(servings) || 30,
        flavors: Array.isArray(flavors) ? flavors : ["Unflavored"],
        costPrice: Number(costPrice) || 0,
        cashPrice: Number(cashPrice),
        originalPrice: originalPrice ? Number(originalPrice) : null,
        discountType: discountType || "none",
        discountValue: Number(discountValue) || 0,
        stock: stockQty,
        lowStockLimit: lowLimit,
        statusId,
        highlightTag: highlightTag || null,
        keyHighlights: Array.isArray(keyHighlights) ? keyHighlights : [],
        coverImage: coverImage || "",
        galleryImages: Array.isArray(galleryImages) ? galleryImages : [],
        description: description || null,
      },
      include: { category: true, brand: true, status: true },
    });

    await prisma.stockLog.create({
      data: {
        id: await generateNextId(prisma, ID_PREFIXES.STOCK_LOG),
        productId: product.id,
        previousStock: 0,
        change: stockQty,
        newStock: stockQty,
        reason: "INITIAL_STOCK",
        note: "Initial supplement vault publication",
      },
    });

    return NextResponse.json(
      {
        ...product,
        flavors: parseJsonValue<string[]>(product.flavors, []),
        keyHighlights: parseJsonValue<string[]>(product.keyHighlights, []),
        galleryImages: parseJsonValue<string[]>(product.galleryImages, []),
        isActive: ["ACTIVE", "LOW_STOCK"].includes(product.status.code),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/products]", err);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
