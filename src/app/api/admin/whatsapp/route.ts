import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { DEFAULT_WHATSAPP_ID } from "@/lib/whatsapp";

const MASKED_TOKEN = "••••••••";

function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

function serializeSetting(s: {
  id: string;
  whatsappApiEnabled: boolean;
  whatsappProvider: string;
  whatsappGatewayUrl: string | null;
  whatsappGatewayToken: string | null;
  whatsappPhoneNumberId: string | null;
  whatsappAccessToken: string | null;
  whatsappBusinessAccountId: string | null;
  whatsappTemplateName: string | null;
  whatsappSupportNumber: string | null;
  whatsappNotifyOrderPlaced: boolean;
  whatsappNotifyDispatched: boolean;
  whatsappNotifyCancelled: boolean;
  adminAlertEmails: string;
  adminAlertWhatsApps: string;
  updatedAt: Date;
}) {
  return {
    id: s.id,
    whatsappApiEnabled: s.whatsappApiEnabled,
    whatsappProvider: s.whatsappProvider || "gateway",
    whatsappGatewayUrl: s.whatsappGatewayUrl || "",
    whatsappGatewayToken: s.whatsappGatewayToken ? MASKED_TOKEN : "",
    hasGatewayToken: Boolean(s.whatsappGatewayToken),
    whatsappPhoneNumberId: s.whatsappPhoneNumberId || "",
    whatsappAccessToken: s.whatsappAccessToken ? MASKED_TOKEN : "",
    hasToken: Boolean(s.whatsappAccessToken),
    whatsappBusinessAccountId: s.whatsappBusinessAccountId || "",
    whatsappTemplateName: s.whatsappTemplateName || "",
    whatsappSupportNumber: s.whatsappSupportNumber || "",
    whatsappNotifyOrderPlaced: s.whatsappNotifyOrderPlaced,
    whatsappNotifyDispatched: s.whatsappNotifyDispatched,
    whatsappNotifyCancelled: s.whatsappNotifyCancelled,
    adminAlertEmails: parseStringArray(s.adminAlertEmails),
    adminAlertWhatsApps: parseStringArray(s.adminAlertWhatsApps),
    updatedAt: s.updatedAt,
  };
}

export async function GET() {
  try {
    const session = await getServerSession();
    if (session && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const existing = await prisma.whatsAppSetting.findUnique({
      where: { id: DEFAULT_WHATSAPP_ID },
    });

    if (!existing) {
      return NextResponse.json({
        configured: false,
        setting: {
          id: DEFAULT_WHATSAPP_ID,
          whatsappApiEnabled: false,
          whatsappProvider: "gateway",
          whatsappGatewayUrl: "",
          whatsappGatewayToken: "",
          hasGatewayToken: false,
          whatsappPhoneNumberId: "",
          whatsappAccessToken: "",
          hasToken: false,
          whatsappBusinessAccountId: "",
          whatsappTemplateName: "",
          whatsappSupportNumber: "",
          whatsappNotifyOrderPlaced: true,
          whatsappNotifyDispatched: true,
          whatsappNotifyCancelled: true,
          adminAlertEmails: [],
          adminAlertWhatsApps: [],
          updatedAt: null,
        },
      });
    }

    return NextResponse.json(
      {
        configured: Boolean(
          existing.whatsappGatewayUrl ||
            (existing.whatsappPhoneNumberId && existing.whatsappAccessToken)
        ),
        setting: serializeSetting(existing),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/admin/whatsapp]", err);
    return NextResponse.json({ error: "Failed to load WhatsApp settings" }, { status: 500 });
  }
}

async function handleUpsert(req: Request) {
  try {
    const session = await getServerSession();
    if (session && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const existing = await prisma.whatsAppSetting.findUnique({
      where: { id: DEFAULT_WHATSAPP_ID },
    });

    const rawToken = typeof body.whatsappAccessToken === "string" ? body.whatsappAccessToken : "";
    const resolvedToken =
      rawToken === MASKED_TOKEN || rawToken.trim() === ""
        ? existing?.whatsappAccessToken ?? null
        : rawToken.trim();

    const rawGatewayToken =
      typeof body.whatsappGatewayToken === "string" ? body.whatsappGatewayToken : "";
    const resolvedGatewayToken =
      rawGatewayToken === MASKED_TOKEN || rawGatewayToken.trim() === ""
        ? existing?.whatsappGatewayToken ?? null
        : rawGatewayToken.trim();

    const adminAlertEmails = Array.isArray(body.adminAlertEmails)
      ? JSON.stringify(
          body.adminAlertEmails
            .filter((e: unknown): e is string => typeof e === "string" && e.trim().length > 0)
            .map((e: string) => e.trim().toLowerCase())
        )
      : existing?.adminAlertEmails ?? "[]";

    const adminAlertWhatsApps = Array.isArray(body.adminAlertWhatsApps)
      ? JSON.stringify(
          body.adminAlertWhatsApps
            .filter((p: unknown): p is string => typeof p === "string" && p.trim().length > 0)
            .map((p: string) => p.trim())
        )
      : existing?.adminAlertWhatsApps ?? "[]";

    const dataPayload = {
      whatsappApiEnabled: Boolean(body.whatsappApiEnabled),
      whatsappProvider:
        body.whatsappProvider === "meta" ? "meta" : "gateway",
      whatsappGatewayUrl:
        typeof body.whatsappGatewayUrl === "string"
          ? body.whatsappGatewayUrl.trim() || null
          : null,
      whatsappGatewayToken: resolvedGatewayToken,
      whatsappPhoneNumberId:
        typeof body.whatsappPhoneNumberId === "string"
          ? body.whatsappPhoneNumberId.trim() || null
          : null,
      whatsappAccessToken: resolvedToken,
      whatsappBusinessAccountId:
        typeof body.whatsappBusinessAccountId === "string"
          ? body.whatsappBusinessAccountId.trim() || null
          : null,
      whatsappTemplateName:
        typeof body.whatsappTemplateName === "string"
          ? body.whatsappTemplateName.trim() || null
          : null,
      whatsappSupportNumber:
        typeof body.whatsappSupportNumber === "string"
          ? body.whatsappSupportNumber.trim() || null
          : null,
      whatsappNotifyOrderPlaced:
        typeof body.whatsappNotifyOrderPlaced === "boolean"
          ? body.whatsappNotifyOrderPlaced
          : true,
      whatsappNotifyDispatched:
        typeof body.whatsappNotifyDispatched === "boolean"
          ? body.whatsappNotifyDispatched
          : true,
      whatsappNotifyCancelled:
        typeof body.whatsappNotifyCancelled === "boolean"
          ? body.whatsappNotifyCancelled
          : true,
      adminAlertEmails,
      adminAlertWhatsApps,
    };

    const saved = await prisma.whatsAppSetting.upsert({
      where: { id: DEFAULT_WHATSAPP_ID },
      update: dataPayload,
      create: {
        id: DEFAULT_WHATSAPP_ID,
        ...dataPayload,
      },
    });

    return NextResponse.json({
      success: true,
      setting: serializeSetting(saved),
    });
  } catch (err) {
    console.error("[PUT /api/admin/whatsapp]", err);
    return NextResponse.json({ error: "Failed to save WhatsApp settings" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  return handleUpsert(req);
}

export async function PUT(req: Request) {
  return handleUpsert(req);
}
