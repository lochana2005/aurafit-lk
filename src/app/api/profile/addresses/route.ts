import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json([]);
    const addresses = await prisma.address.findMany({
      where: { userId: session.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    });
    return NextResponse.json(addresses);
  } catch (err) {
    console.error("[GET /api/profile/addresses]", err);
    return NextResponse.json({ error: "Failed to fetch addresses" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    const body = await req.json();
    const userId = session?.id || body.userId;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const count = await prisma.address.count({ where: { userId } });
    const id = await generateNextId(prisma, ID_PREFIXES.ADDRESS);
    const created = await prisma.address.create({
      data: {
        id,
        userId,
        label: String(body.label || "Home"),
        recipientName: body.recipientName || body.name || null,
        street: String(body.street || body.address || ""),
        city: String(body.city || ""),
        district: String(body.district || "Colombo"),
        postalCode: String(body.postalCode || ""),
        phone: String(body.phone || ""),
        isDefault: count === 0 ? true : Boolean(body.isDefault),
      },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[POST /api/profile/addresses]", err);
    return NextResponse.json({ error: "Failed to create address" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const { id } = body;
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    await prisma.address.updateMany({
      where: { userId: session.id },
      data: { isDefault: false },
    });
    const updated = await prisma.address.update({
      where: { id },
      data: { isDefault: true },
    });
    return NextResponse.json(updated);
  } catch (err) {
    console.error("[PATCH /api/profile/addresses]", err);
    return NextResponse.json({ error: "Failed to set default address" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    await prisma.address.deleteMany({ where: { id, userId: session.id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/profile/addresses]", err);
    return NextResponse.json({ error: "Failed to delete address" }, { status: 500 });
  }
}
