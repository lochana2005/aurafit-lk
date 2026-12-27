import fs from "fs";
import path from "path";
import nodemailer, { type SendMailOptions as NodemailerSendMailOptions } from "nodemailer";
import { prisma } from "@/lib/prisma";

export const DEFAULT_SMTP_ID = "SMTP-DEFAULT";

export interface OtpEmailTemplateParams {
  userName: string;
  code: string;
  expiryMinutes?: number;
}

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: NodemailerSendMailOptions["attachments"];
}

export interface LironFitEmailParams {
  eyebrow: string;
  title: string;
  recipientName?: string;
  introText?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footnote?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://lironfit.lk"
  );
}

/**
 * Parses a raw User-Agent string into a clean human-readable device/browser label
 * without version numbers so email clients never auto-link versions as IPs.
 */
export function formatDeviceLabel(userAgent?: string): string {
  if (!userAgent || !userAgent.trim()) return "Web Browser";
  const ua = userAgent;

  let browser = "Web Browser";
  if (/Edg\//i.test(ua)) browser = "Microsoft Edge";
  else if (/Brave/i.test(ua)) browser = "Brave";
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = "Google Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Mozilla Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

  let os = "";
  if (/iPhone|iPad|iPod/i.test(ua)) os = "iPhone / iOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Macintosh|Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return os ? `${browser} on ${os}` : browser;
}

/**
 * Master Luxury Email Layout for all LironFit.lk transactional emails.
 */
export function renderLironFitEmail({
  eyebrow,
  title,
  recipientName,
  introText,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  footnote,
}: LironFitEmailParams): string {
  const siteUrl = getSiteUrl();
  const fontStack =
    "'Plus Jakarta Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light only" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#050507;background-image:linear-gradient(#050507,#050507);font-family:${fontStack};color:#F4F4F5;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#050507;background-image:linear-gradient(#050507,#050507);padding:44px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;background-color:#111115;background-image:linear-gradient(#111115,#111115);border:1px solid rgba(255,255,255,0.09);border-top:3px solid #E2C275;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:48px 42px;">
              <!-- Signature Wordmark Header -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="padding-bottom:32px;">
                    <div style="text-align:center; padding-bottom: 14px;">
                      <a href="${siteUrl}" style="text-decoration:none !important;border:0;background-color:#0B0B0D;background-image:linear-gradient(#0B0B0D,#0B0B0D);border-radius:12px;padding:14px 20px;display:inline-block;">
                        <img src="cid:lironfit-logo" alt="LironFit LK — Nutrition & Supplements" style="height: 56px; width: auto; max-width: 240px; display: inline-block; border: 0;" />
                      </a>
                    </div>
                    <div style="margin-top:4px;font-size:10px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#E2C275;">
                      ${escapeHtml(eyebrow)}
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Greeting & Intro -->
              ${
                recipientName
                  ? `<p style="margin:0 0 12px 0;font-size:16px;line-height:1.75;color:#F4F4F5;">
                      Hello <strong style="color:#FFFFFF;">${escapeHtml(recipientName)}</strong>,
                    </p>`
                  : ""
              }
              ${
                introText
                  ? `<p style="margin:0 0 28px 0;font-size:15px;line-height:1.75;color:#D4D4D8;">
                      ${escapeHtml(introText)}
                    </p>`
                  : ""
              }

              <!-- Structured Body Content -->
              <div style="margin:0 0 28px 0;">
                ${bodyHtml}
              </div>

              <!-- Solid Champagne Gold Primary CTA -->
              ${
                ctaLabel && ctaUrl
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:32px 0;">
                      <tr>
                        <td align="center">
                          <a href="${ctaUrl}" style="background-color:#E2C275;color:#09090B !important;font-weight:800;font-size:12px;letter-spacing:2px;text-transform:uppercase;padding:15px 30px;border-radius:12px;text-decoration:none !important;display:inline-block;">
                            ${escapeHtml(ctaLabel)}
                          </a>
                        </td>
                      </tr>
                    </table>`
                  : ""
              }

              ${
                footnote
                  ? `<p style="margin:0 0 8px 0;font-size:12px;line-height:1.65;color:#71717A;text-align:center;">
                      ${escapeHtml(footnote)}
                    </p>`
                  : ""
              }

              <!-- 100% Online Store Footer -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:28px;padding-top:22px;border-top:1px solid rgba(255,255,255,0.08);">
                <tr>
                  <td align="center">
                    <div style="margin-bottom:12px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">
                      <a href="${siteUrl}/shop" style="color:#E2C275 !important;text-decoration:none !important;">SHOP VAULT</a>
                      <span style="color:#52525B;padding:0 8px;">•</span>
                      <a href="${siteUrl}/verify" style="color:#E2C275 !important;text-decoration:none !important;">VERIFY BATCH</a>
                      <span style="color:#52525B;padding:0 8px;">•</span>
                      <a href="${siteUrl}/track-order" style="color:#E2C275 !important;text-decoration:none !important;">TRACK ORDER</a>
                    </div>
                    <p style="margin:0;font-size:11px;line-height:1.65;color:#71717A;">
                      100% Online Store • Islandwide Express Delivery across Sri Lanka • 100% Batch-Verified Authentic Nutrition
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Loads the active SMTP configuration from MySQL (`SmtpSetting`) and
 * builds a ready-to-use Nodemailer transporter + sender identity.
 */
export async function getConfiguredMailer() {
  const setting = await prisma.smtpSetting.findUnique({
    where: { id: DEFAULT_SMTP_ID },
  });

  if (!setting) {
    throw new Error(
      "SMTP is not configured yet. Please configure SMTP settings in Admin > Settings."
    );
  }

  if (!setting.isActive) {
    throw new Error(
      "SMTP email delivery is currently disabled in Admin > Settings."
    );
  }

  if (
    !setting.host.trim() ||
    !setting.username.trim() ||
    !setting.password ||
    !setting.fromEmail.trim()
  ) {
    throw new Error(
      "Incomplete SMTP configuration. Host, username, password, and sender email are required."
    );
  }

  const transporter = nodemailer.createTransport({
    host: setting.host.trim(),
    port: setting.port,
    secure: setting.secure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: setting.username.trim(),
      pass: setting.password,
    },
  });

  const fromName = setting.fromName.trim() || "LironFit.lk Concierge";
  const from = `"${fromName.replace(/"/g, "")}" <${setting.fromEmail.trim()}>`;

  return {
    transporter,
    from,
    setting,
  };
}

/**
 * Sends an email using the active database-stored SMTP settings.
 */
export async function sendEmail({ to, subject, html, text, attachments }: SendMailOptions) {
  const { transporter, from } = await getConfiguredMailer();
  const logoPath = path.join(process.cwd(), "public", "lironfit-logo.png");
  const mergedAttachments = Array.isArray(attachments) ? [...attachments] : [];

  if (
    html.includes("cid:lironfit-logo") &&
    fs.existsSync(logoPath) &&
    !mergedAttachments.some(
      (a) => a && typeof a === "object" && "cid" in a && a.cid === "lironfit-logo"
    )
  ) {
    mergedAttachments.push({
      filename: "lironfit-logo.png",
      path: logoPath,
      cid: "lironfit-logo",
    });
  }

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
      text,
      attachments: mergedAttachments.length > 0 ? mergedAttachments : undefined,
    });

    console.log(
      `[Mail] Sent -> to: ${info.accepted.join(", ")} | rejected: ${info.rejected.join(", ")} | messageId: ${info.messageId}`
    );

    return info;
  } catch (err) {
    const e = err as Error & { code?: string; response?: string };
    console.error(
      `[Mail] Failed -> code: ${e?.code} | response: ${e?.response} | message: ${e?.message}`
    );
    throw err;
  }
}

/**
 * 6-digit password reset OTP email.
 */
export function buildOtpEmailTemplate({
  userName,
  code,
  expiryMinutes = 10,
}: OtpEmailTemplateParams): string {
  return renderLironFitEmail({
    eyebrow: "SECURITY VERIFICATION CODE",
    title: "LironFit.lk Security Verification Code",
    recipientName: userName.trim() || "Valued Member",
    introText:
      "We received a request to reset your LironFit.lk account password. Enter the 6-digit verification code below to authorize your new password.",
    bodyHtml: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0E;border:1px solid rgba(226,194,117,0.45);border-radius:14px;">
      <tr>
        <td align="center" style="padding:24px 20px;">
          <div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#A1A1AA;margin-bottom:10px;">
            ONE-TIME VERIFICATION CODE
          </div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:10px;padding-left:10px;color:#E2C275;line-height:1.2;">
            ${escapeHtml(code.trim())}
          </div>
          <div style="margin-top:12px;font-size:12px;color:#E2C275;font-weight:600;">
            Expires in ${expiryMinutes} minutes
          </div>
        </td>
      </tr>
    </table>`,
    footnote:
      "For your protection, never share this code. If you did not request a password reset, you can safely ignore this email.",
  });
}

/**
 * Admin SMTP configuration diagnostic email.
 */
export function buildTestEmailTemplate(recipientEmail: string): string {
  const timestamp = new Date().toLocaleString("en-LK", {
    timeZone: "Asia/Colombo",
    dateStyle: "medium",
    timeStyle: "short",
  });

  return renderLironFitEmail({
    eyebrow: "SYSTEM DIAGNOSTIC • SMTP RELAY",
    title: "LironFit.lk SMTP Verification",
    introText:
      "Your LironFit.lk MySQL-backed SMTP relay is configured and delivering emails properly.",
    bodyHtml: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0E;border:1px solid rgba(255,255,255,0.07);border-radius:14px;">
      <tr>
        <td style="padding:20px 22px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td style="padding:8px 0;font-size:13px;color:#A1A1AA;">Recipient</td>
              <td align="right" style="padding:8px 0;font-size:13px;color:#F4F4F5;font-weight:600;">${escapeHtml(recipientEmail.trim())}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:13px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Sri Lanka Time</td>
              <td align="right" style="padding:8px 0;font-size:13px;color:#E2C275;font-family:monospace;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(timestamp)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`,
  });
}

export async function sendWelcomeEmail(params: {
  to: string;
  name: string;
  memberId: string;
  whatsapp?: string | null;
}) {
  try {
    const siteUrl = getSiteUrl();
    const html = renderLironFitEmail({
      eyebrow: "WELCOME TO THE VAULT",
      title: "Welcome to LironFit.lk",
      recipientName: params.name,
      introText:
        "Your LironFit.lk Vault membership is now active. Enjoy direct importer pricing, QR batch-verified supplements, and express islandwide delivery.",
      bodyHtml: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0E;border:1px solid rgba(255,255,255,0.07);border-radius:14px;">
        <tr>
          <td style="padding:20px 22px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:8px 0;font-size:13px;color:#A1A1AA;">Vault Member ID</td>
                <td align="right" style="padding:8px 0;font-size:13px;color:#E2C275;font-family:monospace;font-weight:700;">${escapeHtml(params.memberId)}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:13px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">WhatsApp Alerts</td>
                <td align="right" style="padding:8px 0;font-size:13px;color:#F4F4F5;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(params.whatsapp || "Not linked")}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>`,
      ctaLabel: "EXPLORE SUPPLEMENT VAULT",
      ctaUrl: `${siteUrl}/shop`,
    });

    await sendEmail({
      to: params.to,
      subject: "Welcome to the LironFit.lk Vault",
      html,
      text: `Welcome to LironFit.lk, ${params.name}! Your Vault Member ID is ${params.memberId}. Explore the store at ${siteUrl}/shop`,
    });
  } catch (err) {
    console.warn("[sendWelcomeEmail] Skipped/failed:", err);
  }
}

export async function sendLoginAlertEmail(params: {
  to: string;
  name: string;
  userAgent?: string;
}) {
  try {
    const siteUrl = getSiteUrl();
    const deviceLabel = formatDeviceLabel(params.userAgent);
    const timestamp = new Date().toLocaleString("en-LK", {
      timeZone: "Asia/Colombo",
      dateStyle: "medium",
      timeStyle: "short",
    });

    const html = renderLironFitEmail({
      eyebrow: "VAULT SECURITY ALERT",
      title: "New Vault Sign-In Detected",
      recipientName: params.name,
      introText:
        "A new sign-in to your LironFit.lk Vault account was detected. Here are the session details:",
      bodyHtml: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0E;border:1px solid rgba(255,255,255,0.07);border-radius:14px;">
        <tr>
          <td style="padding:20px 22px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:8px 0;font-size:13px;color:#A1A1AA;">Sri Lanka Time</td>
                <td align="right" style="padding:8px 0;font-size:13px;color:#F4F4F5;font-weight:600;">${escapeHtml(timestamp)}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:13px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Device / Browser</td>
                <td align="right" style="padding:8px 0;font-size:13px;color:#E2C275;font-weight:600;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(deviceLabel)}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>`,
      ctaLabel: "SECURE MY ACCOUNT",
      ctaUrl: `${siteUrl}/forgot-password`,
      footnote:
        "If this was you, no action is needed. If you do not recognize this activity, reset your password immediately.",
    });

    await sendEmail({
      to: params.to,
      subject: "LironFit.lk — New Vault Sign-In Detected",
      html,
      text: `New LironFit.lk sign-in detected for ${params.name} on ${deviceLabel} at ${timestamp} (Asia/Colombo). Reset password if needed: ${siteUrl}/forgot-password`,
    });
  } catch (err) {
    console.warn("[sendLoginAlertEmail] Skipped/failed:", err);
  }
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  name: string;
  orderNumber: string;
  totalAmount: number;
  paymentMethod: string;
  deliveryAddress: string;
  items: Array<{ productName: string; quantity: number; unitPrice: number }>;
}) {
  try {
    const siteUrl = getSiteUrl();
    const rowsHtml = params.items
      .map(
        (it) =>
          `<tr>
            <td style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px;color:#F4F4F5;">${escapeHtml(it.productName)} × ${it.quantity}</td>
            <td align="right" style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px;font-family:monospace;color:#E2C275;">Rs. ${(it.unitPrice * it.quantity).toLocaleString()}</td>
          </tr>`
      )
      .join("");

    const html = renderLironFitEmail({
      eyebrow: "ORDER CONFIRMED",
      title: `Order ${params.orderNumber} Confirmed`,
      recipientName: params.name,
      introText: `Your order ${params.orderNumber} has been received and queued for QR batch verification.`,
      bodyHtml: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0E;border:1px solid rgba(255,255,255,0.07);border-radius:14px;">
        <tr>
          <td style="padding:20px 22px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              ${rowsHtml}
              <tr>
                <td style="padding:12px 0 8px 0;font-size:13px;font-weight:700;color:#FFFFFF;">Total (${escapeHtml(params.paymentMethod)})</td>
                <td align="right" style="padding:12px 0 8px 0;font-size:15px;font-weight:800;font-family:monospace;color:#E2C275;">Rs. ${params.totalAmount.toLocaleString()}</td>
              </tr>
              <tr>
                <td colspan="2" style="padding-top:10px;border-top:1px solid rgba(255,255,255,0.06);font-size:12px;line-height:1.6;color:#A1A1AA;">
                  <strong style="color:#E2C275;">Delivery Address:</strong> ${escapeHtml(params.deliveryAddress)}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>`,
      ctaLabel: "TRACK YOUR ORDER",
      ctaUrl: `${siteUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}`,
    });

    await sendEmail({
      to: params.to,
      subject: `LironFit.lk — Order ${params.orderNumber} Confirmed`,
      html,
      text: `Order ${params.orderNumber} confirmed! Total: Rs. ${params.totalAmount.toLocaleString()}. Track your order at ${siteUrl}/track-order?order=${params.orderNumber}`,
    });
  } catch (err) {
    console.warn("[sendOrderConfirmationEmail] Skipped/failed:", err);
  }
}

export async function sendOrderStatusEmail(params: {
  to: string;
  name: string;
  orderNumber: string;
  statusCode: string;
  statusLabel: string;
  courierName?: string | null;
  waybillNumber?: string | null;
}) {
  try {
    const siteUrl = getSiteUrl();
    const code = params.statusCode.toUpperCase();
    let activeStep = 1;
    let stageMessage = `Your order status has been updated to ${params.statusLabel}.`;
    if (code.includes("PACK")) {
      activeStep = 2;
      stageMessage =
        "Your stack is being carefully packed & QR batch-verified for dispatch.";
    } else if (
      code.includes("COURIER") ||
      code.includes("DISPATCH") ||
      code.includes("SHIP") ||
      code.includes("TRANSIT")
    ) {
      activeStep = 3;
      stageMessage =
        "Your package is on the way via Islandwide Express Courier.";
    } else if (code.includes("DELIV")) {
      activeStep = 4;
      stageMessage =
        "Your LironFit.lk supplement stack has been delivered. Train hard!";
    }

    const stages = [
      { step: 1, label: "Confirmed" },
      { step: 2, label: "Packed & QR" },
      { step: 3, label: "Dispatched" },
      { step: 4, label: "Delivered" },
    ];
    const progressBarHtml = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:20px;">
      <tr>
        ${stages
          .map((s) => {
            const reached = activeStep >= s.step;
            return `<td width="25%" align="center" style="padding:0 4px;">
              <div style="height:4px;border-radius:4px;background-color:${reached ? "#E2C275" : "#27272A"};margin-bottom:8px;"></div>
              <div style="font-size:10px;font-weight:${activeStep === s.step ? "800" : "600"};letter-spacing:0.5px;text-transform:uppercase;color:${reached ? "#E2C275" : "#71717A"};">${s.label}</div>
            </td>`;
          })
          .join("")}
      </tr>
    </table>`;

    const courierDisplay =
      params.courierName ||
      (activeStep >= 3 ? "Islandwide Express Courier" : undefined);

    const html = renderLironFitEmail({
      eyebrow: `ORDER UPDATE • ${params.statusLabel.toUpperCase()}`,
      title: `Order ${params.orderNumber} — ${params.statusLabel}`,
      recipientName: params.name,
      introText: stageMessage,
      bodyHtml: `${progressBarHtml}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0E;border:1px solid rgba(255,255,255,0.07);border-radius:14px;">
        <tr>
          <td style="padding:20px 22px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:12px 0;font-size:14px;color:#A1A1AA;">Order Number</td>
                <td align="right" style="padding:12px 0;font-size:14px;color:#E2C275;font-family:monospace;font-weight:700;">${escapeHtml(params.orderNumber)}</td>
              </tr>
              <tr>
                <td style="padding:12px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Status</td>
                <td align="right" style="padding:12px 0;font-size:14px;color:#F4F4F5;font-weight:600;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(params.statusLabel)}</td>
              </tr>
              ${
                courierDisplay
                  ? `<tr>
                      <td style="padding:12px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Courier</td>
                      <td align="right" style="padding:12px 0;font-size:14px;color:#F4F4F5;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(courierDisplay)}</td>
                    </tr>`
                  : ""
              }
              ${
                params.waybillNumber
                  ? `<tr>
                      <td style="padding:12px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Waybill</td>
                      <td align="right" style="padding:12px 0;font-size:14px;color:#38BDF8;font-family:monospace;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(params.waybillNumber)}</td>
                    </tr>`
                  : ""
              }
            </table>
          </td>
        </tr>
      </table>`,
      ctaLabel: "TRACK YOUR ORDER",
      ctaUrl: `${siteUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}`,
    });

    await sendEmail({
      to: params.to,
      subject: `LironFit.lk — Order ${params.orderNumber}: ${params.statusLabel}`,
      html,
      text: `Order ${params.orderNumber} update: ${params.statusLabel}. ${stageMessage} Track at ${siteUrl}/track-order?order=${params.orderNumber}`,
    });
  } catch (err) {
    console.warn("[sendOrderStatusEmail] Skipped/failed:", err);
  }
}

export async function sendOrderCancelledEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  cancelReason?: string | null;
  itemsSummary?: string;
  totalLkr?: number;
}) {
  try {
    const siteUrl = getSiteUrl();
    const html = renderLironFitEmail({
      eyebrow: "ORDER CANCELLED",
      title: `Order ${params.orderNumber} Cancelled`,
      recipientName: params.customerName,
      introText: `Your order ${params.orderNumber} has been cancelled.`,
      bodyHtml: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0E;border:1px solid rgba(255,255,255,0.07);border-radius:14px;">
        <tr>
          <td style="padding:20px 22px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:10px 0;font-size:14px;color:#A1A1AA;">Order Number</td>
                <td align="right" style="padding:10px 0;font-size:14px;color:#E2C275;font-family:monospace;font-weight:700;">${escapeHtml(params.orderNumber)}</td>
              </tr>
              ${
                params.cancelReason
                  ? `<tr>
                      <td style="padding:10px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Reason</td>
                      <td align="right" style="padding:10px 0;font-size:14px;color:#F4F4F5;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(params.cancelReason)}</td>
                    </tr>`
                  : ""
              }
              ${
                params.itemsSummary
                  ? `<tr>
                      <td style="padding:10px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Items</td>
                      <td align="right" style="padding:10px 0;font-size:13px;color:#D4D4D8;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(params.itemsSummary)}</td>
                    </tr>`
                  : ""
              }
              ${
                typeof params.totalLkr === "number"
                  ? `<tr>
                      <td style="padding:10px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Order Total</td>
                      <td align="right" style="padding:10px 0;font-size:14px;color:#FFFFFF;font-family:monospace;border-top:1px solid rgba(255,255,255,0.06);">Rs. ${params.totalLkr.toLocaleString()}</td>
                    </tr>`
                  : ""
              }
            </table>
          </td>
        </tr>
      </table>`,
      ctaLabel: "RETURN TO STORE",
      ctaUrl: `${siteUrl}/shop`,
    });

    await sendEmail({
      to: params.to,
      subject: `LironFit.lk — Order ${params.orderNumber} Cancelled`,
      html,
      text: `Your LironFit.lk order ${params.orderNumber} has been cancelled.${params.cancelReason ? ` Reason: ${params.cancelReason}` : ""} Visit ${siteUrl}/shop`,
    });
  } catch (err) {
    console.warn("[sendOrderCancelledEmail] Skipped/failed:", err);
  }
}

export async function sendAdminNewOrderEmail(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  deliveryAddress: string;
  itemsSummary: string;
  totalLkr: number;
  paymentMethod: string;
}) {
  try {
    const siteUrl = getSiteUrl();
    const html = renderLironFitEmail({
      eyebrow: "NEW ORDER ALERT • ADMIN VAULT",
      title: `New Order ${params.orderNumber}`,
      introText: `A new order (${params.orderNumber}) has been placed on LironFit.lk.`,
      bodyHtml: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0E;border:1px solid rgba(255,255,255,0.07);border-radius:14px;">
        <tr>
          <td style="padding:20px 22px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:10px 0;font-size:14px;color:#A1A1AA;">Order Number</td>
                <td align="right" style="padding:10px 0;font-size:14px;color:#E2C275;font-family:monospace;font-weight:700;">${escapeHtml(params.orderNumber)}</td>
              </tr>
              <tr>
                <td style="padding:10px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Customer</td>
                <td align="right" style="padding:10px 0;font-size:14px;color:#F4F4F5;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(params.customerName)} (${escapeHtml(params.customerPhone)})</td>
              </tr>
              <tr>
                <td style="padding:10px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Items</td>
                <td align="right" style="padding:10px 0;font-size:13px;color:#D4D4D8;border-top:1px solid rgba(255,255,255,0.06);">${escapeHtml(params.itemsSummary)}</td>
              </tr>
              <tr>
                <td style="padding:10px 0;font-size:14px;color:#A1A1AA;border-top:1px solid rgba(255,255,255,0.06);">Total (${escapeHtml(params.paymentMethod)})</td>
                <td align="right" style="padding:10px 0;font-size:15px;font-weight:800;color:#E2C275;font-family:monospace;border-top:1px solid rgba(255,255,255,0.06);">Rs. ${params.totalLkr.toLocaleString()}</td>
              </tr>
              <tr>
                <td colspan="2" style="padding-top:10px;border-top:1px solid rgba(255,255,255,0.06);font-size:12px;line-height:1.6;color:#A1A1AA;">
                  <strong style="color:#E2C275;">Delivery Address:</strong> ${escapeHtml(params.deliveryAddress)}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>`,
      ctaLabel: "OPEN ORDER IN ADMIN VAULT",
      ctaUrl: `${siteUrl}/admin/orders`,
    });

    await sendEmail({
      to: params.to,
      subject: `[LironFit.lk] New Order ${params.orderNumber} — Rs. ${params.totalLkr.toLocaleString()}`,
      html,
      text: `New Order ${params.orderNumber} from ${params.customerName} (${params.customerPhone}). Total: Rs. ${params.totalLkr.toLocaleString()}. View at ${siteUrl}/admin/orders`,
    });
  } catch (err) {
    console.warn("[sendAdminNewOrderEmail] Skipped/failed:", err);
  }
}
