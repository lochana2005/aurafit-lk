import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";
import { buildOtpEmailTemplate, sendEmail } from "@/lib/mailer";

const GENERIC_SUCCESS_RESPONSE = {
  success: true,
  message:
    "If an active LironFit.lk account exists for that email, a 6-digit verification code has been dispatched.",
};

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      email?: unknown;
    };

    const rawEmail = String(body.email || "").trim();
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const normalizedEmail = rawEmail.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return NextResponse.json(
        { error: "No account found with this email address." },
        { status: 404 }
      );
    }

    if (user.statusId === "GS-SUSP" || user.statusId === "GS-INACT") {
      return NextResponse.json(
        { error: "This account is inactive. Please contact support." },
        { status: 403 }
      );
    }

    // Invalidate all prior unused OTPs for this user/email
    await prisma.passwordResetToken.updateMany({
      where: {
        OR: [{ userId: user.id }, { email: normalizedEmail }],
        isUsed: false,
      },
      data: { isUsed: true },
    });

    const code = crypto.randomInt(100000, 1000000).toString();
    const expiryMinutes = 10;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
    const tokenId = await generateNextId(prisma, ID_PREFIXES.OTP);

    await prisma.passwordResetToken.create({
      data: {
        id: tokenId,
        userId: user.id,
        email: normalizedEmail,
        code,
        expiresAt,
        attempts: 0,
        isUsed: false,
      },
    });

    try {
      await sendEmail({
        to: user.email,
        subject: "LironFit.lk â€” Your 6-Digit Password Reset Code",
        html: buildOtpEmailTemplate({
          userName: user.name,
          code,
          expiryMinutes,
        }),
        text: `Dear ${user.name},\n\nYour LironFit.lk password reset verification code is: ${code}\nThis code expires in ${expiryMinutes} minutes.\n\nIf you did not request this, you can safely ignore this email.\n\nLironFit.lk Concierge â€¢ Colombo 03, Sri Lanka`,
      });
    } catch (mailError) {
      // Mark the generated token unused/invalidated if delivery failed
      await prisma.passwordResetToken.update({
        where: { id: tokenId },
        data: { isUsed: true },
      });
      const message =
        mailError instanceof Error
          ? mailError.message
          : "Failed to dispatch verification email.";
      console.error("[POST /api/auth/forgot-password] Mail error:", mailError);
      return NextResponse.json({ error: message }, { status: 500 });
    }

    return NextResponse.json(GENERIC_SUCCESS_RESPONSE, { status: 200 });
  } catch (error) {
    console.error("[POST /api/auth/forgot-password] Error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset request right now." },
      { status: 500 }
    );
  }
}
