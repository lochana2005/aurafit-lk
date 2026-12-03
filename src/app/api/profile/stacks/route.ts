import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getGeneralStatusByCode, parseJsonValue } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json([]);
    const stacks = await prisma.savedAiStack.findMany({
      where: { userId: session.id },
      include: { status: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(
      stacks.map((s) => ({
        ...s,
        timingSchedule: parseJsonValue(s.timingSchedule, []),
        items: parseJsonValue(s.items, []),
      }))
    );
  } catch (err) {
    console.error("[GET /api/profile/stacks]", err);
    return NextResponse.json({ error: "Failed to fetch stacks" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const activeStatus = await getGeneralStatusByCode("ACTIVE");
    const id = await generateNextId(prisma, ID_PREFIXES.SAVED_STACK);

    const created = await prisma.savedAiStack.create({
      data: {
        id,
        userId: session.id,
        stackName: String(body.stackName || body.name || "Custom AI Stack"),
        goal: String(body.goal || "Muscle Gain"),
        timingSchedule: body.timingSchedule ?? [],
        items: body.items ?? [],
        totalLkr: Number(body.totalLkr || 0),
        statusId: activeStatus.id,
      },
      include: { status: true },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[POST /api/profile/stacks]", err);
    return NextResponse.json({ error: "Failed to save stack" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    await prisma.savedAiStack.deleteMany({ where: { id, userId: session.id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/profile/stacks]", err);
    return NextResponse.json({ error: "Failed to delete stack" }, { status: 500 });
  }
}
