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
