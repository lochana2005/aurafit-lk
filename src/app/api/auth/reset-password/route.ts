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

    const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
    const cleanCode =
      typeof body.code === "string" ? body.code.replace(/\s+/g, "") : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(cleanCode)) {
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

    const normalizedEmail = rawEmail.toLowerCase();

    const token = await prisma.passwordResetToken.findFirst({
      where: {
        email: normalizedEmail,
        isUsed: false,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!token) {
      return NextResponse.json(
        {
          error:
            "Invalid or expired verification code. Please request a new code.",
        },
        { status: 400 }
      );
    }

    if (token.expiresAt <= new Date()) {
      await prisma.passwordResetToken.update({
        where: { id: token.id },
        data: { isUsed: true },
      });
      return NextResponse.json(
        {
          error:
            "Your verification code has expired. Please request a new 6-digit code.",
        },
        { status: 400 }
      );
    }

    if (token.attempts >= MAX_ATTEMPTS) {
      await prisma.passwordResetToken.update({
        where: { id: token.id },
        data: { isUsed: true },
      });
      return NextResponse.json(
        {
          error:
            "Maximum verification attempts exceeded. Please request a new code.",
        },
        { status: 429 }
      );
    }

    if (token.code !== cleanCode) {
      const nextAttempts = token.attempts + 1;
      const exhausted = nextAttempts >= MAX_ATTEMPTS;

      await prisma.passwordResetToken.update({
        where: { id: token.id },
        data: {
          attempts: nextAttempts,
          ...(exhausted ? { isUsed: true } : {}),
        },
      });

      const remaining = Math.max(0, MAX_ATTEMPTS - nextAttempts);
      return NextResponse.json(
        {
          error: exhausted
            ? "Maximum verification attempts exceeded. Please request a new code."
            : `Incorrect verification code. ${remaining} attempt${
                remaining === 1 ? "" : "s"
              } remaining.`,
        },
        { status: exhausted ? 429 : 400 }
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
          userId: token.userId,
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
