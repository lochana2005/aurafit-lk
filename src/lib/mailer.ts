import nodemailer from "nodemailer";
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
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
    auth: {
      user: setting.username.trim(),
      pass: setting.password,
    },
  });

  const fromName = setting.fromName.trim() || "AuraFit.lk Concierge";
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
export async function sendEmail({ to, subject, html, text }: SendMailOptions) {
  const { transporter, from } = await getConfiguredMailer();

  return transporter.sendMail({
    from,
    to,
    subject,
    html,
    text,
  });
}

/**
 * Generates a luxury inline-CSS HTML email for the 6-digit password reset OTP.
 */
export function buildOtpEmailTemplate({
  userName,
  code,
  expiryMinutes = 10,
}: OtpEmailTemplateParams): string {
  const safeName = escapeHtml(userName.trim() || "Valued Member");
  const safeCode = escapeHtml(code.trim());

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AuraFit.lk Security Verification Code</title>
</head>
<body style="margin:0;padding:0;background-color:#09090B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F4F4F5;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#09090B;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#111115;border:1px solid #27272A;border-radius:16px;overflow:hidden;">
          <!-- Brushed Champagne Gold Top Accent -->
          <tr>
            <td style="height:4px;background:linear-gradient(90deg,#B89742 0%,#E2C275 50%,#B89742 100%);background-color:#E2C275;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Header -->
          <tr>
            <td align="center" style="padding:32px 32px 16px 32px;">
              <div style="font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#E2C275;font-weight:700;margin-bottom:8px;">
                COLOMBO 03 • PRIVATE CONCIERGE
              </div>
              <div style="font-size:26px;letter-spacing:6px;text-transform:uppercase;color:#FFFFFF;font-weight:800;">
                AURAFIT.LK
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:16px 32px 8px 32px;">
              <p style="margin:0 0 16px 0;font-size:15px;line-height:24px;color:#E4E4E7;">
                Dear <strong style="color:#FFFFFF;">${safeName}</strong>,
              </p>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:22px;color:#A1A1AA;">
                We received a request to reset your AuraFit.lk account password. Enter the 6-digit verification code below to authorize your new password.
              </p>
            </td>
          </tr>

          <!-- Gold-Bordered OTP Box -->
          <tr>
            <td align="center" style="padding:8px 32px 24px 32px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="width:100%;background-color:#09090B;border:1px solid #E2C275;border-radius:12px;">
                <tr>
                  <td align="center" style="padding:24px 16px;">
                    <div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#A1A1AA;margin-bottom:10px;">
                      ONE-TIME VERIFICATION CODE
                    </div>
                    <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:10px;padding-left:10px;color:#E2C275;line-height:1.2;">
                      ${safeCode}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Expiration & Security Notice -->
          <tr>
            <td style="padding:0 32px 28px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#16161C;border:1px solid #27272A;border-radius:10px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <p style="margin:0 0 8px 0;font-size:13px;line-height:20px;color:#E2C275;font-weight:600;">
                      Expires in ${expiryMinutes} minutes
                    </p>
                    <p style="margin:0;font-size:12px;line-height:19px;color:#A1A1AA;">
                      For your protection, never share this verification code with anyone. If you did not request a password reset, you can safely ignore this message — your account remains secure.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:20px 32px 28px 32px;border-top:1px solid #27272A;background-color:#0D0D11;">
              <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#E2C275;font-weight:700;">
                AuraFit.lk Concierge
              </p>
              <p style="margin:0;font-size:11px;line-height:18px;color:#71717A;">
                Flagship Supplement Atelier • Colombo 03, Sri Lanka<br />
                100% Batch-Verified Authentic Nutrition
              </p>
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
 * Generates a luxury inline-CSS HTML email for Admin SMTP configuration tests.
 */
export function buildTestEmailTemplate(recipientEmail: string): string {
  const safeRecipient = escapeHtml(recipientEmail.trim());
  const timestamp = new Date().toUTCString();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AuraFit.lk SMTP Verification</title>
</head>
<body style="margin:0;padding:0;background-color:#09090B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F4F4F5;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#09090B;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#111115;border:1px solid #27272A;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="height:4px;background:linear-gradient(90deg,#B89742 0%,#E2C275 50%,#B89742 100%);background-color:#E2C275;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td align="center" style="padding:32px 32px 16px 32px;">
              <div style="font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#E2C275;font-weight:700;margin-bottom:8px;">
                SYSTEM DIAGNOSTIC • SMTP RELAY
              </div>
              <div style="font-size:24px;letter-spacing:6px;text-transform:uppercase;color:#FFFFFF;font-weight:800;">
                AURAFIT.LK
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px 28px 32px;">
              <p style="margin:0 0 14px 0;font-size:14px;line-height:22px;color:#E4E4E7;">
                Your AuraFit.lk MySQL-backed SMTP relay is configured and delivering emails properly.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#09090B;border:1px solid #E2C275;border-radius:10px;">
                <tr>
                  <td style="padding:16px 18px;font-size:12px;line-height:20px;color:#A1A1AA;">
                    <strong style="color:#E2C275;">Recipient:</strong> ${safeRecipient}<br />
                    <strong style="color:#E2C275;">Sent At:</strong> ${escapeHtml(timestamp)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 32px 24px 32px;border-top:1px solid #27272A;background-color:#0D0D11;">
              <p style="margin:0;font-size:11px;color:#71717A;">
                AuraFit.lk Concierge • Colombo 03, Sri Lanka
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
