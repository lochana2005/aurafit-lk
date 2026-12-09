import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ user: null });
    }

    if (session.role === "PARTNER") {
      const partner = await prisma.partner.findUnique({
        where: { id: session.id },
        include: { status: true, promoCodes: { include: { status: true } } },
      });
      if (!partner) return NextResponse.json({ user: null });
      return NextResponse.json({
        user: {
          id: partner.id,
          name: partner.name,
          email: partner.email,
          phone: partner.phone,
          role: { code: "PARTNER", label: "Partner Coach", badgeColor: "#E2C275" },
          status: partner.status,
        },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      include: { role: true, status: true },
    });
    if (!user) return NextResponse.json({ user: null });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        whatsapp: user.whatsapp || "",
        whatsappPromos: user.whatsappPromos,
        fitnessGoal: user.fitnessGoal || "Muscle Gain",
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("[GET /api/auth/me]", err);
    return NextResponse.json({ user: null });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const updated = await prisma.user.update({
      where: { id: session.id },
      data: {
        ...(typeof body.name === "string" && body.name.trim() ? { name: body.name.trim() } : {}),
        ...(typeof body.phone === "string" ? { phone: body.phone.trim() } : {}),
        ...(typeof body.whatsapp === "string" ? { whatsapp: body.whatsapp.trim() || null } : {}),
        ...(typeof body.whatsappPromos === "boolean" ? { whatsappPromos: body.whatsappPromos } : {}),
        ...(typeof body.fitnessGoal === "string" && body.fitnessGoal.trim() ? { fitnessGoal: body.fitnessGoal.trim() } : {}),
      },
      include: { role: true, status: true },
    });

    return NextResponse.json({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        whatsapp: updated.whatsapp || "",
        whatsappPromos: updated.whatsappPromos,
        fitnessGoal: updated.fitnessGoal || "Muscle Gain",
        role: updated.role,
        status: updated.status,
        createdAt: updated.createdAt,
      },
    });
  } catch (err) {
    console.error("[PATCH /api/auth/me]", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
