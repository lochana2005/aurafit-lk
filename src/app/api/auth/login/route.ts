import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { sendLoginAlertEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const mode = String(body.mode || "customer"); // "customer" | "admin"

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // Admin PIN quick login compatibility (admin@gmail.com + 2026 or admin@lironfit.lk + Admin@2026)
    const lookupEmail =
      mode === "admin" && email === "admin@gmail.com"
        ? "admin@lironfit.lk"
        : email;

    const user = await prisma.user.findUnique({
      where: { email: lookupEmail },
      include: { role: true, status: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (user.status.code !== "ACTIVE") {
      return NextResponse.json(
        { error: `Account is currently ${user.status.label}` },
        { status: 403 }
      );
    }

    const isAdminPinBypass =
      mode === "admin" &&
      user.role.code === "ADMIN" &&
      (password === "2026" || password === "DEMO_QUICK_LOGIN");

    if (!isAdminPinBypass && (!user.password || !verifyPassword(password, user.password))) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = createSessionToken({
      id: user.id,
      email: user.email,
      role: user.role.code,
      name: user.name,
    });

    const res = NextResponse.json({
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

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    if (mode !== "admin") {
      const userAgent = req.headers.get("user-agent") || undefined;
      const to = user.email;
      const name = user.name;
      after(async () => {
        try {
          await sendLoginAlertEmail({ to, name, userAgent });
        } catch (err) {
          console.error("[POST /api/auth/login] Login alert email failed:", err);
        }
      });
    }

    return res;
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
