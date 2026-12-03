import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTicketStatusByCode } from "@/lib/statusHelpers";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";

// GET /api/contact?promoCode=...&isPartnerTicket=...
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const promoCode = searchParams.get("promoCode");
    const isPartner = searchParams.get("isPartnerTicket");

    const where: Record<string, unknown> = {};
    if (promoCode) where.promoCode = promoCode.toUpperCase();
    if (isPartner === "true") where.isPartnerTicket = true;

    const messages = await prisma.contactMessage.findMany({
      where,
      include: { status: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(messages);
  } catch (err) {
    console.error("[GET /api/contact]", err);
    return NextResponse.json({ error: "Failed to fetch tickets" }, { status: 500 });
  }
}

// POST /api/contact
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { category, name, email, phone, orderId, isPartnerTicket, promoCode, subject, message } =
      body;

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: "Name, email, and message are required" },
        { status: 400 }
      );
    }

    const newStatus = await getTicketStatusByCode("NEW");
    const msgId = await generateNextId(prisma, ID_PREFIXES.CONTACT_MSG);
    const ticketId = `TKT-2026-${msgId.replace("MSG-", "")}`;

    const created = await prisma.contactMessage.create({
      data: {
        id: msgId,
        ticketId,
        category: category || "General Inquiry",
        name: name.trim(),
        email: email.trim(),
        phone: String(phone || "+94").trim(),
        orderId: orderId?.trim() || null,
        isPartnerTicket: Boolean(isPartnerTicket),
        promoCode: promoCode ? String(promoCode).trim().toUpperCase() : null,
        subject: subject?.trim() || category || "Customer Inquiry",
        message: message.trim(),
        statusId: newStatus.id,
      },
      include: { status: true },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("[POST /api/contact]", err);
    return NextResponse.json({ error: "Failed to submit ticket" }, { status: 500 });
  }
}

// PATCH /api/contact
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, statusCode, adminReply } = body;
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const data: Record<string, unknown> = {};
    if (adminReply !== undefined) {
      data.adminReply = String(adminReply).trim();
    }
    if (statusCode) {
      const st = await getTicketStatusByCode(String(statusCode));
      data.statusId = st.id;
      if (statusCode === "RESOLVED" || statusCode === "CLOSED") {
        data.resolvedAt = new Date();
      } else {
        data.resolvedAt = null;
      }
    } else if (adminReply !== undefined) {
      const inProg = await getTicketStatusByCode("IN_PROGRESS");
      data.statusId = inProg.id;
    }

    const updated = await prisma.contactMessage.update({
      where: { id },
      data,
      include: { status: true },
    });
    return NextResponse.json(updated);
  } catch (err) {
    console.error("[PATCH /api/contact]", err);
    return NextResponse.json({ error: "Failed to update ticket" }, { status: 500 });
  }
}
