import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  hashPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { getGeneralStatusByCode, getRoleByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";
import { sendWelcomeEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const whatsapp = String(body.whatsapp || phone).trim();
    const whatsappPromos =
      typeof body.whatsappPromos === "boolean" ? body.whatsappPromos : true;
    const password = String(body.password || "");
    const fitnessGoal = String(body.fitnessGoal || "Muscle Gain").trim();

    if (!name || !email || !phone || password.length < 6) {
      return NextResponse.json(
        { error: "Name, email, phone, and 6+ char password are required" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const [customerRole, activeStatus] = await Promise.all([
      getRoleByCode("CUSTOMER"),
      getGeneralStatusByCode("ACTIVE"),
    ]);

    const userId = await generateNextId(prisma, ID_PREFIXES.USER);
    const user = await prisma.user.create({
      data: {
        id: userId,
        name,
        email,
        phone,
        whatsapp: whatsapp || null,
        whatsappPromos,
        password: hashPassword(password),
        fitnessGoal,
        roleId: customerRole.id,
        statusId: activeStatus.id,
        lastLoginAt: new Date(),
      },
      include: { role: true, status: true },
    });

    const token = createSessionToken({
      id: user.id,
      email: user.email,
      role: user.role.code,
      name: user.name,
    });

    const welcomePayload = {
      to: user.email,
      name: user.name,
      memberId: user.id,
      whatsapp: user.whatsapp,
    };
    after(async () => {
      try {
        await sendWelcomeEmail(welcomePayload);
      } catch (err) {
        console.error("[POST /api/auth/register] Welcome email failed:", err);
      }
    });

    const res = NextResponse.json(
      {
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
      },
      { status: 201 }
    );

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("[POST /api/auth/register]", err);
    return NextResponse.json(
      { error: "Registration failed" },
      { status: 500 }
    );
  }
}
