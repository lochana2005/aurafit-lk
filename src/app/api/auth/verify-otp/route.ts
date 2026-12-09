import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MAX_ATTEMPTS = 5;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      email?: unknown;
      code?: unknown;
    };

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code =
      typeof body.code === "string" ? body.code.trim().replace(/\s+/g, "") : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Please enter the complete 6-digit verification code." },
        { status: 400 }
      );
    }

    const token = await prisma.passwordResetToken.findFirst({
      where: {
        email,
        isUsed: false,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!token || token.expiresAt < new Date()) {
      if (token) {
        await prisma.passwordResetToken.update({
          where: { id: token.id },
          data: { isUsed: true },
        });
      }
      return NextResponse.json(
        { error: "Verification code expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (token.attempts >= MAX_ATTEMPTS) {
      await prisma.passwordResetToken.update({
        where: { id: token.id },
        data: { isUsed: true },
      });
      return NextResponse.json(
        { error: "Too many failed attempts. Please request a new code." },
        { status: 400 }
      );
    }

    if (token.code !== code) {
      const nextAttempts = token.attempts + 1;
      await prisma.passwordResetToken.update({
        where: { id: token.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= MAX_ATTEMPTS ? { isUsed: true } : {}),
        },
      });
      return NextResponse.json(
        { error: "Incorrect verification code." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: true, message: "Code verified" },
      { status: 200 }
    );
  } catch (error) {
    console.error("[POST /api/auth/verify-otp] Error:", error);
    return NextResponse.json(
      { error: "Unable to verify code right now." },
      { status: 500 }
    );
  }
}
