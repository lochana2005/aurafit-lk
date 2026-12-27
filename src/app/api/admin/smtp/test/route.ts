import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { buildTestEmailTemplate, sendEmail } from "@/lib/mailer";

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (session && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      testEmail?: unknown;
    };

    const testEmail =
      typeof body.testEmail === "string" ? body.testEmail.trim() : "";

    if (!testEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid recipient email for the SMTP test." },
        { status: 400 }
      );
    }

    const info = await sendEmail({
      to: testEmail,
      subject: "LironFit.lk — SMTP Relay Verification Test",
      html: buildTestEmailTemplate(testEmail),
      text: `LironFit.lk SMTP Relay Verification\n\nYour database-stored SMTP settings delivered this test email to ${testEmail}.\n\nLironFit.lk Concierge • Colombo 03, Sri Lanka`,
    });

    return NextResponse.json({
      success: true,
      message: `Test email dispatched to ${testEmail}.`,
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
    });
  } catch (error) {
    console.error("[POST /api/admin/smtp/test] Error:", error);
    const err = error as Error & { code?: string };
    const message =
      err instanceof Error
        ? err.message
        : "SMTP test delivery failed. Check your credentials and port.";
    return NextResponse.json(
      { success: false, error: message, code: err?.code },
      { status: 500 }
    );
  }
}
