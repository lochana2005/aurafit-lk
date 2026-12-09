import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getGeneralStatusByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

function toSlug(str: string) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

// GET /api/categories?includeInactive=true
export async function GET(req: NextRequest) {
  try {
    const includeInactive = new URL(req.url).searchParams.get("includeInactive") === "true";
    const categories = await prisma.category.findMany({
      where: includeInactive ? {} : { status: { code: "ACTIVE" } },
      include: { status: true, _count: { select: { products: true } } },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json(
      categories.map((c) => ({
        ...c,
        isActive: c.status.code === "ACTIVE",
        image: c.imageUrl || "",
      }))
    );
  } catch (err) {
    console.error("[GET /api/categories]", err);
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}

// POST /api/categories
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, tagline, imageUrl, image, sortOrder, statusCode } = body;
    if (!name?.trim()) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    const status = await getGeneralStatusByCode(statusCode || "ACTIVE");
    const slug = toSlug(name.trim());
    const count = await prisma.category.count();
    const id = await generateNextId(prisma, ID_PREFIXES.CATEGORY);

    const category = await prisma.category.create({
      data: {
        id,
        name: name.trim(),
        slug,
        tagline: tagline ?? null,
        imageUrl: imageUrl ?? image ?? null,
        sortOrder: sortOrder ?? count + 1,
        statusId: status.id,
      },
      include: { status: true },
    });
    revalidatePath("/");
    revalidatePath("/admin/categories");
    return NextResponse.json(
      { ...category, isActive: category.status.code === "ACTIVE", image: category.imageUrl || "" },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/categories]", err);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}

// PATCH /api/categories
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, tagline, imageUrl, sortOrder, statusCode } = body;
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const data: Record<string, unknown> = {};
    if (name !== undefined) {
      data.name = String(name).trim();
      data.slug = toSlug(String(name).trim());
    }
    if (tagline !== undefined) data.tagline = tagline;
    if (imageUrl !== undefined) data.imageUrl = imageUrl;
    if (sortOrder !== undefined) data.sortOrder = Number(sortOrder);
    if (statusCode) {
      const st = await getGeneralStatusByCode(statusCode);
      data.statusId = st.id;
    }

    const updated = await prisma.category.update({
      where: { id },
      data,
      include: { status: true },
    });
    return NextResponse.json({
      ...updated,
      isActive: updated.status.code === "ACTIVE",
      image: updated.imageUrl || "",
    });
  } catch (err) {
    console.error("[PATCH /api/categories]", err);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
  }
}

// DELETE /api/categories?id=...
export async function DELETE(req: NextRequest) {
  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/categories]", err);
    return NextResponse.json({ error: "Cannot delete category linked to products" }, { status: 400 });
  }
}
