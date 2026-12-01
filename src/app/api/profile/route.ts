import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { parseJsonValue } from "@/lib/statusHelpers";

async function resolveUser(req: NextRequest) {
  const session = await getServerSession();
  if (session && session.role !== "PARTNER") {
    return prisma.user.findUnique({
      where: { id: session.id },
      include: { role: true, status: true },
    });
  }
  const { searchParams } = new URL(req.url);
  const emailParam = searchParams.get("email")?.trim().toLowerCase();
  if (emailParam) {
    return prisma.user.findUnique({
      where: { email: emailParam },
      include: { role: true, status: true },
    });
  }
  return null;
}

// GET /api/profile
export async function GET(req: NextRequest) {
  try {
    const user = await resolveUser(req);
    if (!user) {
      return NextResponse.json({ user: null, addresses: [], watchlist: [], stacks: [], orders: [] });
    }

    const [addresses, watchlistRows, stacks, orders] = await Promise.all([
      prisma.address.findMany({
        where: { userId: user.id },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      }),
      prisma.watchlistItem.findMany({
        where: { userId: user.id },
        include: {
          status: true,
          product: { include: { category: true, brand: true, status: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.savedAiStack.findMany({
        where: { userId: user.id },
        include: { status: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        where: { OR: [{ userId: user.id }, { customerEmail: user.email }] },
        include: {
          orderStatus: true,
          paymentStatus: true,
          items: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        fitnessGoal: user.fitnessGoal || "Muscle Gain",
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
      },
      addresses,
      watchlist: watchlistRows.map((w) => ({
        id: w.id,
        product: {
          ...w.product,
          flavors: parseJsonValue<string[]>(w.product.flavors, []),
          galleryImages: parseJsonValue<string[]>(w.product.galleryImages, []),
        },
      })),
      stacks: stacks.map((s) => ({
        ...s,
        timingSchedule: parseJsonValue(s.timingSchedule, []),
        items: parseJsonValue(s.items, []),
      })),
      orders,
    });
  } catch (err) {
    console.error("[GET /api/profile]", err);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

// PATCH /api/profile
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const session = await getServerSession();
    const targetId = session?.id || body.userId;
    if (!targetId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: {
        ...(body.name ? { name: String(body.name).trim() } : {}),
        ...(body.email ? { email: String(body.email).trim().toLowerCase() } : {}),
        ...(body.phone ? { phone: String(body.phone).trim() } : {}),
        ...(body.fitnessGoal ? { fitnessGoal: String(body.fitnessGoal).trim() } : {}),
      },
      include: { role: true, status: true },
    });

    return NextResponse.json({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        fitnessGoal: updated.fitnessGoal || "Muscle Gain",
        role: updated.role,
        status: updated.status,
        createdAt: updated.createdAt,
      },
    });
  } catch (err) {
    console.error("[PATCH /api/profile]", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
