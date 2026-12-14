import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { DEFAULT_SMTP_ID } from "@/lib/mailer";

const MASKED_PASSWORD = "â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢";

function serializeSmtpSetting(setting: {
  id: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  isActive: boolean;
  updatedAt: Date;
}) {
  return {
    id: setting.id,
    host: setting.host,
    port: setting.port,
    secure: setting.secure,
    username: setting.username,
    password: setting.password ? MASKED_PASSWORD : "",
    hasPassword: Boolean(setting.password),
    fromName: setting.fromName,
    fromEmail: setting.fromEmail,
    isActive: setting.isActive,
    updatedAt: setting.updatedAt,
  };
}

export async function GET() {
  try {
    const session = await getServerSession();
    if (session && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const existing = await prisma.smtpSetting.findUnique({
      where: { id: DEFAULT_SMTP_ID },
    });

    if (!existing) {
      return NextResponse.json({
        configured: false,
        setting: {
          id: DEFAULT_SMTP_ID,
          host: "",
          port: 587,
          secure: false,
          username: "",
          password: "",
          hasPassword: false,
          fromName: "LironFit.lk Concierge",
          fromEmail: "",
          isActive: true,
          updatedAt: null,
        },
      });
    }

    return NextResponse.json({
      configured: true,
      setting: serializeSmtpSetting(existing),
    });
  } catch (error) {
    console.error("[GET /api/admin/smtp] Error:", error);
    return NextResponse.json(
      { error: "Failed to load SMTP settings from database." },
      { status: 500 }
    );
  }
}

async function handleUpsertSmtp(request: Request) {
  try {
    const session = await getServerSession();
    if (session && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      host?: unknown;
      port?: unknown;
      secure?: unknown;
      username?: unknown;
      password?: unknown;
      fromName?: unknown;
      fromEmail?: unknown;
      isActive?: unknown;
    };

    const host = typeof body.host === "string" ? body.host.trim() : "";
    const parsedPort =
      typeof body.port === "number"
        ? body.port
        : typeof body.port === "string"
        ? Number.parseInt(body.port, 10)
        : 587;
    const secure = Boolean(body.secure);
    const username =
      typeof body.username === "string" ? body.username.trim() : "";
    const rawPassword =
      typeof body.password === "string" ? body.password : "";
    const fromName =
      typeof body.fromName === "string" && body.fromName.trim()
        ? body.fromName.trim()
        : "LironFit.lk Concierge";
    const fromEmail =
      typeof body.fromEmail === "string" ? body.fromEmail.trim() : "";
    const isActive =
      typeof body.isActive === "boolean" ? body.isActive : true;

    if (!host) {
      return NextResponse.json(
        { error: "SMTP host is required." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      return NextResponse.json(
        { error: "SMTP port must be between 1 and 65535." },
        { status: 400 }
      );
    }

    if (!username) {
      return NextResponse.json(
        { error: "SMTP username is required." },
        { status: 400 }
      );
    }

    if (!fromEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
      return NextResponse.json(
        { error: "A valid sender email address is required." },
        { status: 400 }
      );
    }

    const existing = await prisma.smtpSetting.findUnique({
      where: { id: DEFAULT_SMTP_ID },
    });

    const isMaskedOrEmpty =
      rawPassword === MASKED_PASSWORD || rawPassword.trim() === "";

    const resolvedPassword = isMaskedOrEmpty
      ? existing?.password ?? ""
      : rawPassword;

    if (!resolvedPassword) {
      return NextResponse.json(
        { error: "SMTP password / app password is required." },
        { status: 400 }
      );
    }

    const saved = await prisma.smtpSetting.upsert({
      where: { id: DEFAULT_SMTP_ID },
      update: {
        host,
        port: parsedPort,
        secure,
        username,
        password: resolvedPassword,
        fromName,
        fromEmail,
        isActive,
      },
      create: {
        id: DEFAULT_SMTP_ID,
        host,
        port: parsedPort,
        secure,
        username,
        password: resolvedPassword,
        fromName,
        fromEmail,
        isActive,
      },
    });

    return NextResponse.json({
      success: true,
      setting: serializeSmtpSetting(saved),
    });
  } catch (error) {
    console.error("[POST/PUT /api/admin/smtp] Error:", error);
    return NextResponse.json(
      { error: "Failed to save SMTP settings." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return handleUpsertSmtp(request);
}

export async function PUT(request: Request) {
  return handleUpsertSmtp(request);
}
