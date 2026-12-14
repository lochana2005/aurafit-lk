import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const demoKey = body.demo ? String(body.demo).toLowerCase() : null;

    let partner = null;
    if (demoKey === "rohan") {
      partner = await prisma.partner.findUnique({
        where: { email: "rohan@fitstudio.lk" },
        include: { status: true, promoCodes: { include: { status: true } } },
      });
    } else if (demoKey === "kasun") {
      partner = await prisma.partner.findUnique({
        where: { email: "coach@lironfit.lk" },
        include: { status: true, promoCodes: { include: { status: true } } },
      });
    } else {
      partner = await prisma.partner.findFirst({
        where: {
          OR: [{ email: identifier }, { phone: { contains: identifier } }],
        },
        include: { status: true, promoCodes: { include: { status: true } } },
      });
    }

    if (!partner) {
      return NextResponse.json({ error: "Partner account not found" }, { status: 401 });
    }

    if (!demoKey && !verifyPassword(password, partner.password)) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = createSessionToken({
      id: partner.id,
      email: partner.email,
      role: "PARTNER",
      name: partner.name,
    });

    const res = NextResponse.json({
      partner: {
        id: partner.id,
        name: partner.name,
        gymOrBusiness: partner.gymOrBusiness,
        email: partner.email,
        phone: partner.phone,
        promoCodes: partner.promoCodes,
        status: partner.status,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("[POST /api/partner/login]", err);
    return NextResponse.json({ error: "Partner login failed" }, { status: 500 });
  }
}
