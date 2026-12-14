import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { sendWhatsAppNotification } from "@/lib/whatsapp";

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (session && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      phone?: unknown;
      testPhone?: unknown;
    };
    const rawPhone =
      typeof body.phone === "string"
        ? body.phone
        : typeof body.testPhone === "string"
        ? body.testPhone
        : "";
    const targetPhone = rawPhone.trim();

    if (!targetPhone) {
      return NextResponse.json(
        { error: "Please enter a recipient WhatsApp number." },
        { status: 400 }
      );
    }

    const result = await sendWhatsAppNotification(
      targetPhone,
      "*LIRONFIT.LK â€” TEST MESSAGE*\n\nYour WhatsApp API configuration is active and delivering messages properly.",
      "TEST"
    );

    if (!result.sent) {
      return NextResponse.json(
        { error: result.error || "WhatsApp test delivery failed." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      success: true,
      message: `Test WhatsApp dispatched to ${targetPhone}.`,
    });
  } catch (err) {
    console.error("[POST /api/admin/whatsapp/test]", err);
    return NextResponse.json(
      { error: "Failed to send test WhatsApp message." },
      { status: 500 }
    );
  }
}
