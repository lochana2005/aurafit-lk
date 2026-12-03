import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getGeneralStatusByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json([]);
    const rows = await prisma.watchlistItem.findMany({
      where: { userId: session.id },
      include: { product: { include: { category: true, brand: true, status: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(rows);
  } catch (err) {
    console.error("[GET /api/profile/watchlist]", err);
    return NextResponse.json({ error: "Failed to fetch watchlist" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ savedLocallyOnly: true });
    const { productId } = await req.json();
    if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });

    const productExists = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!productExists) return NextResponse.json({ savedLocallyOnly: true });

    const existing = await prisma.watchlistItem.findUnique({
      where: { userId_productId: { userId: session.id, productId } },
    });

    if (existing) {
      await prisma.watchlistItem.delete({ where: { id: existing.id } });
      return NextResponse.json({ action: "removed" });
    }

    const activeStatus = await getGeneralStatusByCode("ACTIVE");
    const id = await generateNextId(prisma, ID_PREFIXES.WATCHLIST);
    const created = await prisma.watchlistItem.create({
      data: { id, userId: session.id, productId, statusId: activeStatus.id },
    });
    return NextResponse.json({ action: "added", item: created }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/profile/watchlist]", err);
    return NextResponse.json({ error: "Failed to toggle watchlist" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ success: true });
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");
    if (productId) {
      await prisma.watchlistItem.deleteMany({ where: { userId: session.id, productId } });
    } else {
      await prisma.watchlistItem.deleteMany({ where: { userId: session.id } });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/profile/watchlist]", err);
    return NextResponse.json({ error: "Failed to remove watchlist" }, { status: 500 });
  }
}
