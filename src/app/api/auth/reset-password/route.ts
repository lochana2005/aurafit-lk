import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

const MAX_ATTEMPTS = 5;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      email?: unknown;
      code?: unknown;
      newPassword?: unknown;
    };

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code =
      typeof body.code === "string" ? body.code.trim().replace(/\s+/g, "") : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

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

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters long." },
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

    const hashedPassword = hashPassword(newPassword);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: token.userId },
        data: { password: hashedPassword },
      });

      await tx.passwordResetToken.updateMany({
        where: {
          OR: [{ userId: token.userId }, { email }],
          isUsed: false,
        },
        data: { isUsed: true },
      });
    });

    return NextResponse.json(
      {
        success: true,
        message: "Password reset successful. You can now sign in.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[POST /api/auth/reset-password] Error:", error);
    return NextResponse.json(
      { error: "Unable to reset password right now. Please try again." },
      { status: 500 }
    );
  }
}
