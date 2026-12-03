import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGeneralStatusByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

function toSlug(str: string) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

// GET /api/brands?includeInactive=true
export async function GET(req: NextRequest) {
  try {
    const includeInactive = new URL(req.url).searchParams.get("includeInactive") === "true";
    const brands = await prisma.brand.findMany({
      where: includeInactive ? {} : { status: { code: "ACTIVE" } },
      include: { status: true, _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(
      brands.map((b) => ({
        ...b,
        isActive: b.status.code === "ACTIVE",
      }))
    );
  } catch (err) {
    console.error("[GET /api/brands]", err);
    return NextResponse.json({ error: "Failed to fetch brands" }, { status: 500 });
  }
}

// POST /api/brands
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, originCountry, statusCode } = body;
    if (!name?.trim()) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    const status = await getGeneralStatusByCode(statusCode || "ACTIVE");
    const slug = toSlug(name.trim());
    const id = await generateNextId(prisma, ID_PREFIXES.BRAND);
    const brand = await prisma.brand.create({
      data: {
        id,
        name: name.trim(),
        slug,
        originCountry: originCountry || "USA Direct",
        statusId: status.id,
      },
      include: { status: true },
    });
    return NextResponse.json(
      { ...brand, isActive: brand.status.code === "ACTIVE" },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/brands]", err);
    return NextResponse.json({ error: "Failed to create brand" }, { status: 500 });
  }
}

// PATCH /api/brands
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, originCountry, statusCode } = body;
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const data: Record<string, unknown> = {};
    if (name !== undefined) {
      data.name = String(name).trim();
      data.slug = toSlug(String(name).trim());
    }
    if (originCountry !== undefined) data.originCountry = originCountry;
    if (statusCode) {
      const st = await getGeneralStatusByCode(statusCode);
      data.statusId = st.id;
    }

    const updated = await prisma.brand.update({
      where: { id },
      data,
      include: { status: true },
    });
    return NextResponse.json({
      ...updated,
      isActive: updated.status.code === "ACTIVE",
    });
  } catch (err) {
    console.error("[PATCH /api/brands]", err);
    return NextResponse.json({ error: "Failed to update brand" }, { status: 500 });
  }
}

// DELETE /api/brands?id=...
export async function DELETE(req: NextRequest) {
  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    await prisma.brand.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/brands]", err);
    return NextResponse.json({ error: "Cannot delete brand linked to products" }, { status: 400 });
  }
}
