import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/brands
export async function GET() {
  try {
    const brands = await prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(brands);
  } catch (err) {
    console.error("[GET /api/brands]", err);
    return NextResponse.json({ error: "Failed to fetch brands" }, { status: 500 });
  }
}

// POST /api/brands
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, originCountry } = body;
    if (!name?.trim()) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const brand = await prisma.brand.create({
      data: { name: name.trim(), slug, originCountry: originCountry ?? "USA" },
    });
    return NextResponse.json(brand, { status: 201 });
  } catch (err) {
    console.error("[POST /api/brands]", err);
    return NextResponse.json({ error: "Failed to create brand" }, { status: 500 });
  }
}
