import { prisma } from "@/lib/prisma";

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
    "https://aurafit.lk"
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
  const trackLink =
    params.trackingUrl ||
    `${siteUrl}/track-order?order=${encodeURIComponent(params.orderNumber)}`;

  return [
    `*AURAFIT.LK — ORDER CONFIRMED*`,
    ``,
    `Hello ${params.customerName},`,
    `Thank you for your order *${params.orderNumber}*!`,
    ``,
    `*Items:* ${params.itemsSummary}`,
    `*Total:* Rs. ${params.totalLkr.toLocaleString()} (${params.paymentMethod})`,
    ``,
    `Your stack is queued for QR batch verification & Islandwide Express Delivery.`,
    `*Live Tracking:* ${trackLink}`,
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
    `*AURAFIT.LK — ORDER DISPATCHED*`,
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
    `*AURAFIT.LK — ORDER CANCELLED*`,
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
    `*AURAFIT.LK — NEW ORDER ALERT*`,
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

export async function sendWhatsAppNotification(
  phone: string | null | undefined,
  message: string,
  eventType: WhatsAppEventType
): Promise<{ sent: boolean; deepLink: string | null; error?: string }> {
  const cleanPhone = formatSriLankaWhatsApp(phone);
  const deepLink = cleanPhone ? buildWhatsAppDeepLink(cleanPhone, message) : null;

  if (!cleanPhone) {
    return { sent: false, deepLink: null, error: "Invalid or missing phone number" };
  }

  try {
    const setting = await prisma.whatsAppSetting.findUnique({
      where: { id: DEFAULT_WHATSAPP_ID },
    });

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
        ? { chatId: `${cleanPhone}@c.us`, message }
        : isUltraMsg
        ? { token: gatewayToken, to: `+${cleanPhone}`, body: message }
        : { phone: cleanPhone, message, eventType };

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

    const res = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: cleanPhone,
          type: "text",
          text: { preview_url: true, body: message },
        }),
      }
    );

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const errMsg =
        errData?.error?.message || `Meta Graph API returned ${res.status}`;
      console.warn(`[WhatsApp] Meta API failed:`, errMsg);
      return { sent: false, deepLink, error: errMsg };
    }

    console.info(`[WhatsApp] Sent via Meta Cloud API (${eventType}) to ${cleanPhone}`);
    return { sent: true, deepLink };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "WhatsApp API request failed";
    console.warn("[WhatsApp] Error:", msg);
    return { sent: false, deepLink, error: msg };
  }
}
