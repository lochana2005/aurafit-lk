import dns from "node:dns";
import { prisma } from "@/lib/prisma";

dns.setDefaultResultOrder("ipv4first");

export const DEFAULT_WHATSAPP_ID = "WHATSAPP-DEFAULT";

export type WhatsAppEventType =
  | "ORDER_PLACED"
  | "ORDER_DISPATCHED"
  | "ORDER_CANCELLED"
  | "ADMIN_ALERT"
  | "TEST";

function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://lironfit.lk"
  );
}

/**
 * Normalizes Sri Lankan phone numbers (`077...`, `+9477...`, `77...`) into `9477...`.
 */
export function formatSriLankaWhatsApp(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("94") && digits.length >= 11) return digits;
  if (digits.startsWith("0") && digits.length >= 10) return `94${digits.slice(1)}`;
  if (digits.length === 9 && digits.startsWith("7")) return `94${digits}`;
  return digits.length >= 9 ? digits : null;
}

export function buildWhatsAppDeepLink(phone: string, message: string): string {
  const cleanPhone = formatSriLankaWhatsApp(phone) || phone.replace(/\D/g, "");
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildOrderPlacedWhatsApp(params: {
  customerName: string;
  orderNumber: string;
  itemsSummary: string;
  totalLkr: number;
  paymentMethod: string;
  trackingUrl?: string;
}): string {
  const siteUrl = getSiteUrl();
  const divider = "\u2500".repeat(20);
  const trackLink =
    params.trackingUrl ||
    `${siteUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}`;

  const itemLines = params.itemsSummary
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => `\u2022 ${item.replace(/\s*[x×]\s*/gi, " \u00D7 ")}`);

  return [
    `*LIRONFIT LK \u2014 ORDER CONFIRMED*`,
    divider,
    ``,
    `Hello *${params.customerName}*,`,
    `Your order is confirmed and queued for QR batch verification & Islandwide Express Delivery.`,
    ``,
    `*ORDER SUMMARY*`,
    `\u2022 *Order ID:* ${params.orderNumber}`,
    `\u2022 *Payment:* ${params.paymentMethod}`,
    `\u2022 *Total:* Rs. ${params.totalLkr.toLocaleString()}`,
    ``,
    `*ITEMS*`,
    ...(itemLines.length > 0 ? itemLines : [`\u2022 ${params.itemsSummary}`]),
    ``,
    `*LIVE TRACKING*`,
    trackLink,
  ].join("\n");
}

export function buildOrderDispatchedWhatsApp(params: {
  customerName: string;
  orderNumber: string;
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string;
}): string {
  const siteUrl = getSiteUrl();
  const trackLink =
    params.trackingUrl ||
    `${siteUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}`;

  return [
    `*LIRONFIT LK \u2014 ORDER DISPATCHED*`,
    `\u2500`.repeat(20),
    ``,
    `Hello ${params.customerName},`,
    `Your order *${params.orderNumber}* is on the way via Islandwide Express Delivery!`,
    ``,
    `*Courier:* ${params.courierName}`,
    `*Tracking Number:* ${params.trackingNumber}`,
    ``,
    `*Live Tracking Link:* ${trackLink}`,
  ].join("\n");
}

export function buildOrderCancelledWhatsApp(params: {
  customerName: string;
  orderNumber: string;
  cancelReason?: string | null;
}): string {
  const siteUrl = getSiteUrl();
  return [
    `*LIRONFIT LK \u2014 ORDER CANCELLED*`,
    `\u2500`.repeat(20),
    ``,
    `Hello ${params.customerName},`,
    `Your order *${params.orderNumber}* has been cancelled.`,
    params.cancelReason ? `*Reason:* ${params.cancelReason}` : null,
    ``,
    `If you have any questions or would like to place a new order, visit ${siteUrl}/shop`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function buildAdminNewOrderWhatsApp(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryCity: string;
  itemsSummary: string;
  totalLkr: number;
  paymentMethod: string;
  adminOrdersUrl?: string;
}): string {
  const siteUrl = getSiteUrl();
  const adminUrl = params.adminOrdersUrl || `${siteUrl}/admin/orders`;
  return [
    `*LIRONFIT LK \u2014 NEW ORDER ALERT*`,
    `\u2500`.repeat(20),
    ``,
    `*Order:* ${params.orderNumber}`,
    `*Customer:* ${params.customerName} (${params.customerPhone})`,
    `*City:* ${params.deliveryCity}`,
    `*Items:* ${params.itemsSummary}`,
    `*Total:* Rs. ${params.totalLkr.toLocaleString()} (${params.paymentMethod})`,
    ``,
    `*Open Admin Vault:* ${adminUrl}`,
  ].join("\n");
}

export function appendSupportFooter(
  message: string,
  supportNumber?: string | null
): string {
  const divider = '\u2500'.repeat(20);
  const normalizedSupportPhone =
    formatSriLankaWhatsApp(supportNumber) || '94762555196';

  return [
    message.trimEnd(),
    '',
    divider,
    '\u26A0\uFE0F _Automated Alert \u2014 Do Not Reply_',
    'Please do not send replies to this automated number.',
    '\uD83D\uDCAC *Need help?* Chat with support:',
    'https://wa.me/' + normalizedSupportPhone,
  ].join('\n');
}

export async function sendWhatsAppNotification(
  phone: string | null | undefined,
  message: string,
  eventType: WhatsAppEventType
): Promise<{ sent: boolean; deepLink: string | null; error?: string }> {
  const cleanPhone = formatSriLankaWhatsApp(phone);

  if (!cleanPhone) {
    return { sent: false, deepLink: null, error: "Invalid or missing phone number" };
  }

  let deepLink: string | null = buildWhatsAppDeepLink(cleanPhone, message);

  try {
    const setting = await prisma.whatsAppSetting.findUnique({
      where: { id: DEFAULT_WHATSAPP_ID },
    });

    const isCustomerOrderEvent =
      eventType === "ORDER_PLACED" ||
      eventType === "ORDER_DISPATCHED" ||
      eventType === "ORDER_CANCELLED";

    const finalMessage = isCustomerOrderEvent
      ? appendSupportFooter(message, setting?.whatsappSupportNumber)
      : message;

    deepLink = buildWhatsAppDeepLink(cleanPhone, finalMessage);

    const apiEnabled = setting?.whatsappApiEnabled ?? false;
    const provider = setting?.whatsappProvider || "gateway";

    if (!apiEnabled && eventType !== "TEST") {
      return { sent: false, deepLink };
    }

    if (eventType === "ORDER_PLACED" && setting && !setting.whatsappNotifyOrderPlaced) {
      return { sent: false, deepLink };
    }
    if (eventType === "ORDER_DISPATCHED" && setting && !setting.whatsappNotifyDispatched) {
      return { sent: false, deepLink };
    }
    if (eventType === "ORDER_CANCELLED" && setting && !setting.whatsappNotifyCancelled) {
      return { sent: false, deepLink };
    }

    if (provider === "gateway") {
      const gatewayUrl = setting?.whatsappGatewayUrl?.trim() || "";
      const gatewayToken = setting?.whatsappGatewayToken?.trim() || "";
      if (!gatewayUrl) {
        return {
          sent: false,
          deepLink,
          error: "WhatsApp Gateway Endpoint URL is not configured.",
        };
      }

      const isGreenApi = gatewayUrl.toLowerCase().includes("green-api.com");
      const isUltraMsg = gatewayUrl.toLowerCase().includes("ultramsg.com");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (!isGreenApi && !isUltraMsg && gatewayToken) {
        headers.Authorization = `Bearer ${gatewayToken}`;
      }

      const payload = isGreenApi
        ? { chatId: `${cleanPhone}@c.us`, message: finalMessage }
        : isUltraMsg
        ? { token: gatewayToken, to: `+${cleanPhone}`, body: finalMessage }
        : { phone: cleanPhone, message: finalMessage, eventType };

      const res = await fetch(gatewayUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.warn(`[WhatsApp] Gateway failed (${res.status}):`, errText);
        return {
          sent: false,
          deepLink,
          error: `Gateway returned ${res.status}`,
        };
      }

      console.info(`[WhatsApp] Sent via Gateway (${eventType}) to ${cleanPhone}`);
      return { sent: true, deepLink };
    }

    const phoneNumberId =
      setting?.whatsappPhoneNumberId?.trim() ||
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ||
      "";
    const accessToken =
      setting?.whatsappAccessToken?.trim() ||
      process.env.WHATSAPP_ACCESS_TOKEN?.trim() ||
      "";

    if (!phoneNumberId || !accessToken) {
      return {
        sent: false,
        deepLink,
        error: "Meta WhatsApp Cloud API credentials are not configured.",
      };
    }

    const templateName = setting?.whatsappTemplateName?.trim() || "hello_world";
    const graphUrl = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;
    const metaHeaders = {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    };

    const res = await fetch(graphUrl, {
      method: "POST",
      headers: metaHeaders,
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "text",
        text: { preview_url: true, body: finalMessage },
      }),
    });

    if (res.ok) {
      console.info(`[WhatsApp] Sent via Meta Cloud API (${eventType}) to ${cleanPhone}`);
      return { sent: true, deepLink };
    }

    const errData = await res.json().catch(() => ({}));
    const errCode = errData?.error?.code;
    const errMsg =
      errData?.error?.message || `Meta Graph API returned ${res.status}`;
    const isWindowError =
      errCode === 131047 ||
      /24.?hour|window|re-?engagement|template/i.test(errMsg);

    if (!isWindowError && !setting?.whatsappTemplateName?.trim()) {
      console.warn(`[WhatsApp] Meta API failed:`, errMsg);
      return { sent: false, deepLink, error: errMsg };
    }

    const sanitizedMessage = finalMessage
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 1024);

    const templatePayload =
      templateName === "hello_world"
        ? {
            name: "hello_world",
            language: { code: "en_US" },
          }
        : {
            name: templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: sanitizedMessage }],
              },
            ],
          };

    const tplRes = await fetch(graphUrl, {
      method: "POST",
      headers: metaHeaders,
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: templatePayload,
      }),
    });

    if (!tplRes.ok) {
      const tplErrData = await tplRes.json().catch(() => ({}));
      const tplErrMsg =
        tplErrData?.error?.message || `Meta Template API returned ${tplRes.status}`;
      console.warn(`[WhatsApp] Meta Template API failed:`, tplErrMsg);
      return { sent: false, deepLink, error: tplErrMsg };
    }

    console.info(
      `[WhatsApp] Sent via Meta Template "${templateName}" (${eventType}) to ${cleanPhone}`
    );
    return { sent: true, deepLink };
  } catch (err) {
    const e = err as Error & { cause?: { code?: string; message?: string } };
    const msg = e instanceof Error ? e.message : "WhatsApp API request failed";
    console.warn("[WhatsApp] Error:", {
      message: msg,
      causeCode: e?.cause?.code,
      causeMessage: e?.cause?.message,
    });
    return { sent: false, deepLink, error: msg };
  }
}
