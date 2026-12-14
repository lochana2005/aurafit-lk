export type OfferDiscountType = "percentage" | "fixed_lkr" | "bundle";
export type OfferTargetScope = "entire_store" | "category" | "product";
export type OfferComputedStatus = "LIVE" | "SCHEDULED" | "EXPIRED" | "PAUSED";

export interface ComboCustomItem {
  id: string;
  name: string;
  costLkr: number;
  retailValueLkr: number;
  badgeType: "INCLUDED ITEM" | "FREE GIFT";
}

export interface ComboPack {
  id: string;
  name: string;
  tagline: string;
  artworkImage: string;
  galleryImages?: string[];
  productIds: string[];
  customItems?: ComboCustomItem[];
  freeGiftTag?: string;
  regularPrice?: number;
  costPriceOverride?: number;
  bundlePrice: number;
  showCountdown: boolean;
  endDate?: string;
  isActive: boolean;
}

export const SEED_COMBOS: ComboPack[] = [
  {
    id: "combo_lean_muscle",
    name: "LEAN MUSCLE STACK",
    tagline:
      "Gold Standard 100% Isolate + Micronized Creatine Monohydrate + LironFit Shaker Bottle.",
    artworkImage: "/images/products/gold-standard-isolate.png",
    productIds: ["prod_1", "prod_3"],
    customItems: [
      {
        id: "citem_shaker_1",
        name: "LironFit Shaker Bottle 700ml",
        costLkr: 850,
        retailValueLkr: 2500,
        badgeType: "FREE GIFT",
      },
    ],
    freeGiftTag: "FREE SHAKER",
    regularPrice: 46500,
    bundlePrice: 38500,
    showCountdown: true,
    endDate: "2026-12-03T23:59:59",
    isActive: true,
  },
  {
    id: "combo_mass_builder",
    name: "MASS BUILDER PRO BUNDLE",
    tagline:
      "High-calorie Critical Mass 6 kg paired with explosive C4 Original Pre-Workout.",
    artworkImage: "/images/products/critical-mass.png",
    productIds: ["prod_2", "prod_4"],
    customItems: [
      {
        id: "citem_wraps_1",
        name: "Heavy-Duty Wrist Wraps",
        costLkr: 950,
        retailValueLkr: 2800,
        badgeType: "FREE GIFT",
      },
    ],
    freeGiftTag: "FREE WRIST WRAPS",
    regularPrice: 51200,
    bundlePrice: 43500,
    showCountdown: false,
    isActive: true,
  },
];

export interface TimedOffer {
  id: string;
  headline: string;
  subtitle: string;
  badgeText: string;
  discountType: OfferDiscountType;
  discountValue: number;
  promoCode?: string;
  targetScope: OfferTargetScope;
  targetCategory?: string;
  targetProductId?: string;
  targetProductName?: string;
  bannerImage: string;
  galleryImages?: string[];
  startDate: string;
  endDate: string;
  showCountdown: boolean;
  isActive: boolean;
}

export const SEED_OFFERS: TimedOffer[] = [
  {
    id: "offer_flash_whey",
    headline: "GOLD STANDARD ISOLATE FLASH DROP",
    subtitle:
      "Limited-time vault release on 100% Whey Isolate tubs with verified USA batch seals.",
    badgeText: "20% OFF",
    discountType: "percentage",
    discountValue: 20,
    promoCode: "FLASH20",
    targetScope: "category",
    targetCategory: "Whey Protein",
    bannerImage: "/images/products/gold-standard-isolate.png",
    startDate: "2026-11-27T00:00:00",
    endDate: "2026-12-03T23:59:59",
    showCountdown: true,
    isActive: true,
  },
  {
    id: "offer_bundle_pre",
    headline: "PRE-WORKOUT + CREATINE POWER STACK",
    subtitle:
      "Claim a complimentary LironFit Shaker & Micronized Creatine sample with any Pre-Workout.",
    badgeText: "FREE SHAKER + CREATINE",
    discountType: "bundle",
    discountValue: 0,
    promoCode: "STACKVIP",
    targetScope: "category",
    targetCategory: "Pre Workout",
    bannerImage: "/images/products/c4-preworkout.png",
    startDate: "2026-11-28T00:00:00",
    endDate: "2026-12-01T20:00:00",
    showCountdown: true,
    isActive: true,
  },
  {
    id: "offer_scheduled_dec",
    headline: "DECEMBER MASS GAINER BLITZ",
    subtitle:
      "Flat Rs. 4,500 off all 6 kg high-calorie lean mass formulas for islandwide athletes.",
    badgeText: "SAVE Rs. 4,500",
    discountType: "fixed_lkr",
    discountValue: 4500,
    promoCode: "MASS4500",
    targetScope: "category",
    targetCategory: "Mass Gainer",
    bannerImage: "/images/products/critical-mass.png",
    startDate: "2026-12-05T00:00:00",
    endDate: "2026-12-10T23:59:59",
    showCountdown: true,
    isActive: true,
  },
  {
    id: "offer_expired_nov",
    headline: "BLACK WEEK CREATINE DROP",
    subtitle: "15% off Micronized Creatine Monohydrate 400g tubs.",
    badgeText: "15% OFF",
    discountType: "percentage",
    discountValue: 15,
    promoCode: "CR15",
    targetScope: "category",
    targetCategory: "Creatine",
    bannerImage: "/images/products/creatine-monohydrate.png",
    startDate: "2026-11-15T00:00:00",
    endDate: "2026-11-20T23:59:59",
    showCountdown: true,
    isActive: true,
  },
];

export function getOfferStatus(
  offer: TimedOffer,
  nowMs: number
): OfferComputedStatus {
  if (!offer.isActive) return "PAUSED";
  const startMs = Date.parse(offer.startDate);
  const endMs = Date.parse(offer.endDate);
  if (!Number.isNaN(startMs) && nowMs < startMs) return "SCHEDULED";
  if (!Number.isNaN(endMs) && nowMs > endMs) return "EXPIRED";
  return "LIVE";
}

export function getCountdownParts(endDateIso: string, nowMs: number) {
  const endMs = Date.parse(endDateIso);
  const diff = Math.max(0, (Number.isNaN(endMs) ? nowMs : endMs) - nowMs);
  const totalSeconds = Math.floor(diff / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    isExpired: diff <= 0,
  };
}
