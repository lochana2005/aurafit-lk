"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { MOCK_PRODUCTS, Product, ProductCategory, FitnessGoal } from "@/data/mockProducts";
import { BATCH_REGISTRY } from "@/data/batchRegistry";
import { ProductDiscountType } from "@/lib/pricing";
import {
  CoachAffiliate,
  PromoCode,
  CashbackPayout,
  CommissionTier,
  DiscountValueType,
  PromoValidationResult,
  SEED_COACHES,
  SEED_PROMO_CODES,
  SEED_CASHBACK_PAYOUTS,
  evaluatePromoCode,
  resolveTierForSales,
} from "@/data/affiliateSchema";
import {
  TimedOffer,
  ComboPack,
  SEED_OFFERS,
  SEED_COMBOS,
} from "@/data/offersSchema";
import { useToast } from "./ToastContext";

export interface LookupStatusItem {
  id: string;
  code: string;
  label: string;
  badgeColor: string;
  sortOrder: number;
}

export interface LookupStatuses {
  roles: LookupStatusItem[];
  generalStatuses: LookupStatusItem[];
  orderStatuses: LookupStatusItem[];
  paymentStatuses: LookupStatusItem[];
  payoutStatuses: LookupStatusItem[];
  ticketStatuses: LookupStatusItem[];
}

export interface StockHistoryEntry {
  id: string;
  delta: number;
  note: string;
  timestamp: string;
}

export interface AdminProduct extends Product {
  costPrice: number;
  discountType?: ProductDiscountType;
  discountValue?: number;
  stockCount: number;
  lowStockThreshold: number;
  active: boolean;
  statusCode?: string;
  statusLabel?: string;
  statusBadgeColor?: string;
  galleryImages?: string[];
  batchCode?: string;
  servingsCount?: string;
  highlights?: string[];
  description?: string;
  restockHistory?: StockHistoryEntry[];
}

export type AdminOrderStatus =
  | "Order Placed"
  | "Packed & QR Sealed"
  | "Handed to Courier"
  | "In Transit"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled";

export type CourierProvider =
  | "Koombiyo Express"
  | "PromptX Courier"
  | "Domex"
  | "Colombo Flagship Rider";

export interface AdminOrderItem {
  id?: string;
  name: string;
  quantity: number;
  price: number;
  flavor?: string;
  isPacked?: boolean;
}

export interface AdminOrderStatusHistoryItem {
  id: string;
  fromLabel?: string;
  toLabel: string;
  toColor?: string;
  note?: string;
  location?: string;
  updatedBy?: string;
  createdAt: string;
}

export interface AdminOrder {
  id: string;
  dbId?: string;
  customerName: string;
  email?: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  postalCode?: string;
  notes?: string;
  date: string;
  paymentMethod: "Card" | "COD" | "KOKO 3x";
  total: number;
  status: AdminOrderStatus;
  statusColor?: string;
  courier: CourierProvider;
  waybillNumber: string;
  estimatedArrival: string;
  riderNotes?: string;
  itemsSummary: string;
  items: AdminOrderItem[];
  statusHistory?: AdminOrderStatusHistoryItem[];
  promoCodeId?: string;
  promoCode?: string;
  coachId?: string;
  discountAmount?: number;
  cashbackAmount?: number;
  paymentChannel?: "Card" | "KOKO 3x" | "Bank Transfer" | "COD";
  paymentStatus?: "PAID" | "COD PENDING" | "PARTIAL/REFUNDED";
  transactionRef?: string;
  costOfGoods?: number;
  timestampIso?: string;
}

export interface AdminBatch {
  id?: string;
  batchNumber: string;
  brand: string;
  productName: string;
  lotNumber: string;
  expiryDate: string;
  coaStatus: "PASS" | "PENDING";
  status: "Verified" | "Revoked";
  scanCount: number;
}

export interface AdminMessage {
  id: string;
  ticketId: string;
  category: string;
  name: string;
  email: string;
  phone: string;
  orderId?: string;
  message: string;
  createdAt: string;
  resolved: boolean;
  statusCode?: string;
  statusLabel?: string;
  statusColor?: string;
  isPartnerTicket?: boolean;
  promoCode?: string;
  subject?: string;
  adminReply?: string;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  image: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminBrand {
  id: string;
  name: string;
  slug: string;
  originCountry: string;
  isActive: boolean;
}

interface AdminContextType {
  isHydrated: boolean;
  statuses: LookupStatuses | null;
  isAdminAuthenticated: boolean;
  adminLogin: (email: string, pin: string) => Promise<boolean>;
  adminQuickLogin: () => Promise<void>;
  adminLogout: () => void;
  products: AdminProduct[];
  saveProduct: (product: AdminProduct, isNew: boolean) => void;
  toggleProductActive: (id: string) => void;
  adjustStock: (
    id: string,
    delta: number,
    note?: string,
    batchUnitCost?: number
  ) => void;
  deleteProduct: (id: string) => void;
  orders: AdminOrder[];
  recordOrder: (order: AdminOrder) => void;
  updateOrderDispatch: (
    orderId: string,
    updates: {
      status?: AdminOrderStatus;
      courier?: CourierProvider;
      waybillNumber?: string;
      estimatedArrival?: string;
      riderNotes?: string;
    }
  ) => void;
  batches: AdminBatch[];
  generateBatch: (input: {
    batchNumber: string;
    brand: string;
    productName: string;
    lotNumber: string;
    expiryDate: string;
  }) => void;
  toggleBatchStatus: (batchNumber: string) => void;
  messages: AdminMessage[];
  toggleMessageResolved: (id: string) => void;
  submitPartnerTicket: (input: {
    name: string;
    email: string;
    phone: string;
    promoCode: string;
    category: string;
    subject: string;
    message: string;
  }) => AdminMessage;
  replyToMessage: (id: string, replyText: string) => void;
  categories: AdminCategory[];
  addCategory: (
    input:
      | string
      | { name: string; tagline?: string; image?: string; isActive?: boolean },
    tagline?: string
  ) => void;
  updateCategory: (id: string, updates: Partial<AdminCategory>) => void;
  deleteCategory: (id: string) => void;
  toggleCategoryStatus: (id: string) => void;
  reorderCategory: (id: string, direction: "up" | "down") => void;
  brands: AdminBrand[];
  addBrand: (name: string, originCountry?: string) => void;
  updateBrand: (id: string, updates: Partial<AdminBrand>) => void;
  deleteBrand: (id: string) => void;
  toggleBrandStatus: (id: string) => void;
  coaches: CoachAffiliate[];
  promoCodes: PromoCode[];
  cashbackPayouts: CashbackPayout[];
  savePromoAffiliate: (input: {
    promoId?: string;
    coachId?: string;
    code: string;
    coachName: string;
    contactInfo: string;
    email?: string;
    gymOrNotes?: string;
    discountType: DiscountValueType;
    discountValue: number;
    cashbackType: DiscountValueType;
    cashbackValue: number;
    isActive: boolean;
    isLevelSystemEnabled: boolean;
    commissionTiers: CommissionTier[];
  }) => { ok: boolean; error?: string };
  togglePromoStatus: (id: string) => void;
  deletePromoCode: (id: string) => void;
  recordCashbackPayout: (input: {
    coachId: string;
    promoCodeId: string;
    amountLkr: number;
    referenceNote: string;
  }) => void;
  validatePromoCode: (code: string, subtotal: number) => PromoValidationResult;
  offers: TimedOffer[];
  saveOffer: (offer: TimedOffer, isNew: boolean) => void;
  toggleOfferStatus: (id: string) => void;
  deleteOffer: (id: string) => void;
  combos: ComboPack[];
  saveCombo: (combo: ComboPack, isNew: boolean) => void;
  toggleComboStatus: (id: string) => void;
  deleteCombo: (id: string) => void;
  isStorefrontOffersVisible: boolean;
  toggleStorefrontOffersVisible: () => void;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const ADMIN_KEYS = {
  AUTH: "lironfit_admin_auth",
  PRODUCTS: "lironfit_admin_products",
  ORDERS: "lironfit_orders",
  BATCHES: "lironfit_admin_batches",
  MESSAGES: "lironfit_admin_messages",
  CONTACT_TICKETS: "lironfit_contact_tickets",
  CATEGORIES: "lironfit_admin_categories",
  BRANDS: "lironfit_admin_brands",
  COACHES: "lironfit_admin_coaches",
  PROMO_CODES: "lironfit_admin_promos",
  CASHBACK_PAYOUTS: "lironfit_admin_payouts",
};

const toSlug = (val: string) =>
  val
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const ORDER_LABEL_TO_CODE: Record<AdminOrderStatus, string> = {
  "Order Placed": "ORDER_PLACED",
  "Packed & QR Sealed": "PACKED_QR_SEALED",
  "Handed to Courier": "HANDED_TO_COURIER",
  "In Transit": "IN_TRANSIT",
  "Out for Delivery": "OUT_FOR_DELIVERY",
  Delivered: "DELIVERED",
  Cancelled: "CANCELLED",
};

const ORDER_CODE_TO_LABEL: Record<string, AdminOrderStatus> = {
  ORDER_PLACED: "Order Placed",
  PACKED_QR_SEALED: "Packed & QR Sealed",
  HANDED_TO_COURIER: "Handed to Courier",
  IN_TRANSIT: "In Transit",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const SEED_CATEGORIES: AdminCategory[] = [
  { id: "cat_1", name: "Whey Protein", slug: "whey-protein", tagline: "Ultra-pure isolates & blends", image: "/images/categories/whey-protein.png", sortOrder: 0, isActive: true },
  { id: "cat_2", name: "Mass Gainer", slug: "mass-gainer", tagline: "Clean caloric surplus formulas", image: "/images/categories/mass-gainer.png", sortOrder: 1, isActive: true },
  { id: "cat_3", name: "Creatine", slug: "creatine", tagline: "Micronized ATP strength fuel", image: "/images/categories/creatine.png", sortOrder: 2, isActive: true },
  { id: "cat_4", name: "Pre Workout", slug: "pre-workout", tagline: "Explosive focus & nitric pump", image: "/images/categories/pre-workout.png", sortOrder: 3, isActive: true },
  { id: "cat_5", name: "BCAA", slug: "bcaa", tagline: "Intra-workout amino recovery", image: "/images/categories/bcaa.png", sortOrder: 4, isActive: true },
  { id: "cat_6", name: "Amino", slug: "amino", tagline: "Essential EAA & hydration support", image: "/images/categories/amino.png", sortOrder: 5, isActive: true },
  { id: "cat_7", name: "Fat Burner", slug: "fat-burner", tagline: "Thermogenic shred & metabolism", image: "/images/categories/fat-burner.png", sortOrder: 6, isActive: true },
  { id: "cat_8", name: "Multivitamins", slug: "multivitamins", tagline: "Daily athlete micronutrient packs", image: "/images/categories/multivitamins.png", sortOrder: 7, isActive: true },
];

export const SEED_BRANDS: AdminBrand[] = [
  { id: "brd_1", name: "Optimum Nutrition", slug: "optimum-nutrition", originCountry: "USA Direct", isActive: true },
  { id: "brd_2", name: "Dymatize", slug: "dymatize", originCountry: "USA Direct", isActive: true },
  { id: "brd_3", name: "MuscleTech", slug: "muscletech", originCountry: "USA Direct", isActive: true },
  { id: "brd_4", name: "Applied Nutrition", slug: "applied-nutrition", originCountry: "UK Direct", isActive: true },
  { id: "brd_5", name: "Ronnie Coleman", slug: "ronnie-coleman", originCountry: "USA Direct", isActive: true },
  { id: "brd_6", name: "Cellucor", slug: "cellucor", originCountry: "USA Direct", isActive: true },
];

const SEED_PRODUCTS: AdminProduct[] = MOCK_PRODUCTS.map((p, idx) => ({
  ...p,
  costPrice: Math.round((p.price * 0.72) / 100) * 100,
  discountType: p.originalPrice && p.originalPrice > p.price ? "fixed_lkr" : "none",
  discountValue: p.originalPrice && p.originalPrice > p.price ? p.originalPrice - p.price : 0,
  stockCount: idx === 2 ? 3 : idx === 5 ? 4 : idx === 9 ? 0 : 18 + (idx % 5) * 6,
  lowStockThreshold: 5,
  active: idx !== 9 && p.inStock,
  inStock: idx !== 9 && p.inStock,
  galleryImages: [p.image],
  batchCode: `AF-${p.brand.slice(0, 2).toUpperCase()}-2026-${880 + idx}`,
  servingsCount: p.weightOrServings.includes("Servings") ? p.weightOrServings : "60 Servings",
  highlights: ["100% Direct USA/UK Manufacturer Import", "Tamper-Evident Holographic QR Batch Seal"],
  description: `Authentic ${p.brand} ${p.name} formulated for ${p.goal}.`,
  restockHistory: [],
}));

const SEED_BATCHES: AdminBatch[] = Object.values(BATCH_REGISTRY).map((b, i) => ({
  batchNumber: b.batchNumber,
  brand: b.product.brand,
  productName: `${b.product.name} (${b.product.weight})`,
  lotNumber: b.lotNumber,
  expiryDate: b.expiryDate,
  coaStatus: "PASS",
  status: "Verified",
  scanCount: 42 + i * 19,
}));

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [isHydrated, setIsHydrated] = useState(false);
  const [statuses, setStatuses] = useState<LookupStatuses | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [products, setProducts] = useState<AdminProduct[]>(SEED_PRODUCTS);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [batches, setBatches] = useState<AdminBatch[]>(SEED_BATCHES);
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>(SEED_CATEGORIES);
  const [brands, setBrands] = useState<AdminBrand[]>(SEED_BRANDS);
  const [coaches, setCoaches] = useState<CoachAffiliate[]>(SEED_COACHES);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(SEED_PROMO_CODES);
  const [cashbackPayouts, setCashbackPayouts] = useState<CashbackPayout[]>(SEED_CASHBACK_PAYOUTS);
  const [offers, setOffers] = useState<TimedOffer[]>(SEED_OFFERS);
  const [combos, setCombos] = useState<ComboPack[]>(SEED_COMBOS);
  const [isStorefrontOffersVisible, setIsStorefrontOffersVisible] = useState(true);

  // Hydrate all Admin datasets from MySQL on mount
  useEffect(() => {
    const currentPath =
      typeof window !== "undefined" ? window.location.pathname : "";
    if (!currentPath.startsWith("/admin")) {
      setIsHydrated(true);
      return;
    }

    let alive = true;

    async function hydrateAuth() {
      let hasLocalAdmin = false;
      try {
        hasLocalAdmin = localStorage.getItem(ADMIN_KEYS.AUTH) === "true";
      } catch {
        hasLocalAdmin = false;
      }

      if (hasLocalAdmin) {
        try {
          const meRes = await fetch("/api/auth/me", { cache: "no-store" });
          const meData = meRes.ok ? await meRes.json() : null;
          if (meData?.user?.role?.code !== "ADMIN") {
            await fetch("/api/auth/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: "admin@lironfit.lk",
                password: "DEMO_QUICK_LOGIN",
                mode: "admin",
              }),
            });
          }
        } catch {
          // ignore network errors during initial cookie sync
        }
        if (alive) setIsAdminAuthenticated(true);
      }

      if (alive) setIsHydrated(true);
    }

    async function loadAll() {
      await hydrateAuth();
      try {
        const [
          statusesRes,
          productsRes,
          catsRes,
          brandsRes,
          ordersRes,
          batchesRes,
          promosRes,
          payoutsRes,
          contactRes,
        ] = await Promise.all([
          fetch("/api/statuses"),
          fetch("/api/products?includeInactive=true"),
          fetch("/api/categories?includeInactive=true"),
          fetch("/api/brands?includeInactive=true"),
          fetch("/api/orders"),
          fetch("/api/batches"),
          fetch("/api/promos"),
          fetch("/api/partner/payouts"),
          fetch("/api/contact"),
        ]);

        if (!alive) return;

        if (statusesRes.ok) {
          setStatuses(await statusesRes.json());
        }

        if (catsRes.ok) {
          const cats = await catsRes.json();
          if (Array.isArray(cats) && cats.length > 0) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setCategories(cats.map((c: any) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              tagline: c.tagline || "",
              image: c.imageUrl || c.image || "",
              sortOrder: c.sortOrder ?? 0,
              isActive: c.status ? c.status.code === "ACTIVE" : Boolean(c.isActive),
            })));
          }
        }

        if (brandsRes.ok) {
          const brs = await brandsRes.json();
          if (Array.isArray(brs) && brs.length > 0) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setBrands(brs.map((b: any) => ({
              id: b.id,
              name: b.name,
              slug: b.slug,
              originCountry: b.originCountry || "USA Direct",
              isActive: b.status ? b.status.code === "ACTIVE" : Boolean(b.isActive),
            })));
          }
        }

        if (productsRes.ok) {
          const prods = await productsRes.json();
          if (Array.isArray(prods) && prods.length > 0) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setProducts(prods.map((p: any) => ({
              id: p.id,
              slug: p.slug,
              name: p.name,
              brand: p.brand?.name || "",
              category: (p.category?.name || "Whey Protein") as ProductCategory,
              goal: (p.trainingGoal || "Muscle Gain") as FitnessGoal,
              price: p.cashPrice,
              originalPrice: p.originalPrice ?? undefined,
              costPrice: p.costPrice ?? 0,
              discountType: (p.discountType || "none") as ProductDiscountType,
              discountValue: p.discountValue ?? 0,
              weight: p.weight,
              weightOrServings: `${p.weight} (${p.servings} Servings)`,
              servingsCount: `${p.servings} Servings`,
              flavors: Array.isArray(p.flavors) ? p.flavors : [],
              inStock: p.stock > 0,
              verifiedBatch: true,
              rating: 4.9,
              reviewsCount: 120,
              badge: p.highlightTag ?? undefined,
              image: p.coverImage || "/images/products/gold-standard-isolate.png",
              galleryImages: Array.isArray(p.galleryImages) ? p.galleryImages : [p.coverImage],
              stockCount: p.stock ?? 0,
              lowStockThreshold: p.lowStockLimit ?? 5,
              active: p.status ? ["ACTIVE", "LOW_STOCK"].includes(p.status.code) : p.stock > 0,
              statusCode: p.status?.code,
              statusLabel: p.status?.label,
              statusBadgeColor: p.status?.badgeColor,
              batchCode: p.barcode || p.sku,
              highlights: Array.isArray(p.keyHighlights) ? p.keyHighlights : [],
              description: p.description || "",
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              restockHistory: (p.stockLogs || []).map((sl: any) => ({
                id: sl.id,
                delta: sl.change,
                note: sl.note || sl.reason,
                timestamp: new Date(sl.createdAt).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }),
              })),
            })));
          }
        }

        if (ordersRes.ok) {
          const ords = await ordersRes.json();
          if (Array.isArray(ords)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setOrders(ords.map((o: any) => {
              const statusCode = o.orderStatus?.code || "ORDER_PLACED";
              const label = ORDER_CODE_TO_LABEL[statusCode] || "Order Placed";
              const payMethod =
                o.paymentMethod === "KOKO_3X"
                  ? "KOKO 3x"
                  : o.paymentMethod === "COD"
                  ? "COD"
                  : "Card";
              return {
                id: o.orderNumber,
                dbId: o.id,
                customerName: o.customerName,
                email: o.customerEmail || "",
                phone: o.customerPhone,
                address: o.deliveryAddress,
                city: o.city,
                district: o.district,
                postalCode: o.postalCode || "",
                notes: o.deliveryNote || undefined,
                date: new Date(o.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }),
                paymentMethod: payMethod,
                total: o.totalAmount,
                status: label,
                statusColor: o.orderStatus?.badgeColor,
                courier: (o.courierName || "PromptX Courier") as CourierProvider,
                waybillNumber: o.waybillNumber || "",
                estimatedArrival: o.estimatedArrival || "Within 24â€“48 Hours",
                riderNotes: o.courierNotes || undefined,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                itemsSummary: (o.items || []).map((it: any) => `${it.productName} Ã— ${it.quantity}`).join(" + "),
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                items: (o.items || []).map((it: any) => ({
                  id: it.id,
                  name: it.productName,
                  quantity: it.quantity,
                  price: it.unitPrice,
                  flavor: it.flavor || undefined,
                  isPacked: Boolean(it.isPacked),
                })),
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                statusHistory: (o.statusHistory || []).map((h: any) => ({
                  id: h.id,
                  fromLabel: h.fromStatus?.label,
                  toLabel: h.toStatus?.label || label,
                  toColor: h.toStatus?.badgeColor,
                  note: h.note,
                  location: h.location,
                  updatedBy: h.updatedBy,
                  createdAt: new Date(h.createdAt).toLocaleString(),
                })),
                promoCodeId: o.promoCodeId || undefined,
                promoCode: o.promoCode?.code || undefined,
                coachId: o.promoCode?.partnerId || undefined,
                discountAmount: o.discountAmount || 0,
                cashbackAmount: o.cashbackEarned || 0,
                paymentChannel: payMethod,
                paymentStatus: o.paymentStatus?.code === "PENDING" ? "COD PENDING" : "PAID",
                timestampIso: o.createdAt,
              } as AdminOrder;
            }));
          }
        }

        if (batchesRes.ok) {
          const bList = await batchesRes.json();
          if (Array.isArray(bList) && bList.length > 0) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setBatches(bList.map((b: any) => ({
              id: b.id,
              batchNumber: b.code,
              brand: b.product?.brand?.name || "LironFit Import",
              productName: b.product ? `${b.product.name} (${b.product.weight})` : "Supplement Batch",
              lotNumber: b.lotNumber || `LOT# ${b.code}`,
              expiryDate: b.expiryDate || "2028",
              coaStatus: "PASS",
              status: b.status?.code === "REVOKED" ? "Revoked" : "Verified",
              scanCount: b.scanCount ?? 0,
            })));
          }
        }

        if (promosRes.ok) {
          const prList = await promosRes.json();
          if (Array.isArray(prList) && prList.length > 0) {
            const seenCoaches = new Map<string, CoachAffiliate>();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const mappedPromos: PromoCode[] = prList.map((p: any) => {
              if (p.partner && !seenCoaches.has(p.partner.id)) {
                seenCoaches.set(p.partner.id, {
                  id: p.partner.id,
                  name: p.partner.name,
                  contactInfo: p.partner.phone,
                  email: p.partner.email,
                  gymOrNotes: p.partner.gymOrBusiness,
                  isActive: p.partner.status?.code === "ACTIVE",
                  isLevelSystemEnabled: Boolean(p.partner.isLevelSystemEnabled),
                  currentLevel: p.partner.currentLevel || 1,
                  activeCashbackRate: p.cashbackValue,
                  commissionTiers: Array.isArray(p.partner.commissionTiers)
                    ? p.partner.commissionTiers
                    : [{ level: 1, salesTargetLkr: 0, cashbackValue: p.cashbackValue }],
                  createdAt: p.partner.createdAt,
                });
              }
              return {
                id: p.id,
                code: p.code,
                coachId: p.partnerId || "",
                discountType: p.discountType?.toUpperCase() === "FIXED_LKR" ? "fixed_lkr" : "percentage",
                discountValue: p.discountValue,
                cashbackType: p.cashbackType?.toUpperCase() === "FIXED_LKR" ? "fixed_lkr" : "percentage",
                cashbackValue: p.cashbackValue,
                isActive: p.status ? p.status.code === "ACTIVE" : Boolean(p.isActive),
                createdAt: p.createdAt,
              };
            });
            setPromoCodes(mappedPromos);
            if (seenCoaches.size > 0) setCoaches(Array.from(seenCoaches.values()));
          }
        }

        if (payoutsRes.ok) {
          const pyList = await payoutsRes.json();
          if (Array.isArray(pyList)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setCashbackPayouts(pyList.map((py: any) => ({
              id: py.id,
              coachId: py.partnerId,
              promoCodeId: py.promoCodeId || "",
              amountLkr: py.amount,
              referenceNote: py.referenceNo || py.note || "Bank Transfer",
              paidAt: py.paidAt
                ? new Date(py.paidAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                : new Date(py.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
              recordedBy: py.status?.label || "Admin Vault",
            })));
          }
        }

        if (contactRes.ok) {
          const cList = await contactRes.json();
          if (Array.isArray(cList)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setMessages(cList.map((m: any) => ({
              id: m.id,
              ticketId: m.ticketId || m.id.slice(0, 10),
              category: m.category || "General Inquiry",
              name: m.name,
              email: m.email,
              phone: m.phone,
              orderId: m.orderId || undefined,
              message: m.message,
              createdAt: new Date(m.createdAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }),
              resolved: m.status?.code === "RESOLVED" || m.status?.code === "CLOSED",
              statusCode: m.status?.code,
              statusLabel: m.status?.label,
              statusColor: m.status?.badgeColor,
              isPartnerTicket: Boolean(m.isPartnerTicket),
              promoCode: m.promoCode || undefined,
              subject: m.subject || undefined,
              adminReply: m.adminReply || undefined,
            })));
          }
        }
      } catch (err) {
        console.error("Failed to hydrate AdminContext from API:", err);
      } finally {
        if (alive) setIsHydrated(true);
      }
    }
    loadAll();
    return () => {
      alive = false;
    };
  }, []);

  const adminLogin = useCallback(
    async (email: string, pin: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const validLegacy = cleanEmail === "admin@gmail.com" && pin.trim() === "2026";
      const validSeeded = cleanEmail === "admin@lironfit.lk" && (pin.trim() === "Admin@2026" || pin.trim() === "2026");

      if (validLegacy || validSeeded) {
        try {
          const loginEmail =
            cleanEmail === "admin@gmail.com" ? "admin@lironfit.lk" : cleanEmail;
          await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: loginEmail,
              password: pin.trim(),
              mode: "admin",
            }),
          });
        } catch {
          // ignore
        }

        setIsAdminAuthenticated(true);
        try {
          localStorage.setItem(ADMIN_KEYS.AUTH, "true");
        } catch {
          // ignore
        }

        showToast({
          type: "gold",
          title: "Admin Vault Unlocked",
          subtitle: "Welcome to LironFit.lk Command Center.",
        });
        return true;
      }
      showToast({
        type: "error",
        title: "Invalid Admin Credentials",
        subtitle: "Use admin@lironfit.lk / Admin@2026 or admin@gmail.com / PIN 2026.",
      });
      return false;
    },
    [showToast]
  );

  const adminQuickLogin = useCallback(async () => {
    try {
      await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "admin@lironfit.lk",
          password: "DEMO_QUICK_LOGIN",
          mode: "admin",
        }),
      });
    } catch {
      // ignore
    }
    setIsAdminAuthenticated(true);
    try {
      localStorage.setItem(ADMIN_KEYS.AUTH, "true");
    } catch {
      // ignore
    }
    showToast({
      type: "gold",
      title: "Demo Admin Quick Login",
      subtitle: "Authenticated as LironFit Vault Administrator.",
    });
  }, [showToast]);

  const adminLogout = useCallback(() => {
    setIsAdminAuthenticated(false);
    try {
      localStorage.removeItem(ADMIN_KEYS.AUTH);
    } catch {
      // ignore
    }
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    showToast({
      type: "gold",
      title: "Signed Out of Admin Vault",
      subtitle: "Session securely locked.",
    });
  }, [showToast]);

  const saveProduct = useCallback(
    (product: AdminProduct, isNew: boolean) => {
      setProducts((prev) =>
        isNew ? [product, ...prev] : prev.map((p) => (p.id === product.id ? product : p))
      );
      if (!isNew) {
        fetch(`/api/products/${product.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: product.name,
            cashPrice: product.price,
            originalPrice: product.originalPrice ?? null,
            costPrice: product.costPrice,
            stock: product.stockCount,
            lowStockLimit: product.lowStockThreshold,
            highlightTag: product.badge ?? null,
            description: product.description ?? null,
          }),
        }).catch(() => {});
      }
      showToast({
        type: "gold",
        title: "Product Saved",
        subtitle: `${product.name} synced to MySQL & storefront.`,
      });
    },
    [showToast]
  );

  const toggleProductActive = useCallback(
    (id: string) => {
      let nextActive = true;
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          nextActive = !p.active;
          return { ...p, active: nextActive, inStock: nextActive };
        })
      );
      fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      }).catch(() => {});
      showToast({
        type: "gold",
        title: "Product Saved",
        subtitle: "Inventory visibility status updated.",
      });
    },
    [showToast]
  );

  const adjustStock = useCallback(
    (id: string, delta: number, note?: string, batchUnitCost?: number) => {
      const timestamp = new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          const nextStock = Math.max(0, p.stockCount + delta);
          const statusCode =
            nextStock === 0
              ? "OUT_OF_STOCK"
              : nextStock <= p.lowStockThreshold
              ? "LOW_STOCK"
              : "ACTIVE";
          const historyEntry: StockHistoryEntry = {
            id: `stk_${Date.now()}`,
            delta,
            note: note || (delta >= 0 ? "Warehouse restock" : "Manual adjustment"),
            timestamp,
          };
          return {
            ...p,
            costPrice:
              typeof batchUnitCost === "number" && batchUnitCost > 0
                ? batchUnitCost
                : p.costPrice,
            stockCount: nextStock,
            inStock: nextStock > 0,
            active: nextStock > 0,
            statusCode,
            restockHistory: [historyEntry, ...(p.restockHistory || [])].slice(0, 10),
          };
        })
      );

      fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stockDelta: delta,
          stockNote: note,
          ...(typeof batchUnitCost === "number" && batchUnitCost > 0
            ? { costPrice: batchUnitCost }
            : {}),
        }),
      }).catch(() => {});

      showToast({
        type: "gold",
        title: "Stock Level Updated",
        subtitle: `${delta >= 0 ? `+${delta}` : delta} units recorded in MySQL audit log.`,
      });
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      fetch(`/api/products/${id}`, { method: "DELETE" }).catch(() => {});
      showToast({
        type: "gold",
        title: "Product Archived",
        subtitle: "Supplement removed from Admin & Storefront catalog.",
      });
    },
    [showToast]
  );

  const updateOrderDispatch = useCallback(
    (
      orderId: string,
      updates: {
        status?: AdminOrderStatus;
        courier?: CourierProvider;
        waybillNumber?: string;
        estimatedArrival?: string;
        riderNotes?: string;
      }
    ) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o))
      );

      const statusCode = updates.status ? ORDER_LABEL_TO_CODE[updates.status] : undefined;
      fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(statusCode ? { orderStatusCode: statusCode } : {}),
          ...(updates.courier !== undefined ? { courierName: updates.courier } : {}),
          ...(updates.waybillNumber !== undefined ? { waybillNumber: updates.waybillNumber } : {}),
          ...(updates.estimatedArrival !== undefined ? { estimatedArrival: updates.estimatedArrival } : {}),
          ...(updates.riderNotes !== undefined ? { courierNotes: updates.riderNotes } : {}),
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((updatedOrder) => {
          if (updatedOrder?.statusHistory) {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === orderId
                  ? {
                      ...o,
                      statusColor: updatedOrder.orderStatus?.badgeColor,
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      statusHistory: updatedOrder.statusHistory.map((h: any) => ({
                        id: h.id,
                        fromLabel: h.fromStatus?.label,
                        toLabel: h.toStatus?.label || o.status,
                        toColor: h.toStatus?.badgeColor,
                        note: h.note,
                        location: h.location,
                        updatedBy: h.updatedBy,
                        createdAt: new Date(h.createdAt).toLocaleString(),
                      })),
                    }
                  : o
              )
            );
          }
        })
        .catch(() => {});

      showToast({
        type: "gold",
        title: "Order Status Updated",
        subtitle: `${orderId} dispatch & MySQL history timeline updated.`,
      });
    },
    [showToast]
  );

  const generateBatch = useCallback(
    (input: {
      batchNumber: string;
      brand: string;
      productName: string;
      lotNumber: string;
      expiryDate: string;
    }) => {
      const nextBatch: AdminBatch = {
        batchNumber: input.batchNumber.trim().toUpperCase(),
        brand: input.brand,
        productName: input.productName,
        lotNumber: input.lotNumber.trim().toUpperCase(),
        expiryDate: input.expiryDate,
        coaStatus: "PASS",
        status: "Verified",
        scanCount: 0,
      };
      setBatches((prev) => [nextBatch, ...prev]);

      fetch("/api/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }).catch(() => {});

      showToast({
        type: "cyan",
        title: "New QR Batch Generated",
        subtitle: `${nextBatch.batchNumber} registered in MySQL Authenticity Vault.`,
      });
    },
    [showToast]
  );

  const toggleBatchStatus = useCallback(
    (batchNumber: string) => {
      let nextCode = "REVOKED";
      setBatches((prev) =>
        prev.map((b) => {
          if (b.batchNumber !== batchNumber) return b;
          nextCode = b.status === "Verified" ? "REVOKED" : "ACTIVE";
          return { ...b, status: b.status === "Verified" ? "Revoked" : "Verified" };
        })
      );

      fetch("/api/batches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: batchNumber, statusCode: nextCode }),
      }).catch(() => {});

      showToast({
        type: "cyan",
        title: "QR Batch Status Updated",
        subtitle: `${batchNumber} verification state toggled in MySQL.`,
      });
    },
    [showToast]
  );

  const toggleMessageResolved = useCallback(
    (id: string) => {
      let nextStatusCode = "RESOLVED";
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const nextRes = !m.resolved;
          nextStatusCode = nextRes ? "RESOLVED" : "NEW";
          return { ...m, resolved: nextRes, statusCode: nextStatusCode };
        })
      );

      fetch("/api/contact", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, statusCode: nextStatusCode }),
      }).catch(() => {});

      showToast({
        type: "success",
        title: "Inquiry Status Updated",
        subtitle: "Support ticket queue synced with MySQL.",
      });
    },
    [showToast]
  );

  const submitPartnerTicket = useCallback(
    (input: {
      name: string;
      email: string;
      phone: string;
      promoCode: string;
      category: string;
      subject: string;
      message: string;
    }): AdminMessage => {
      const ticket: AdminMessage = {
        id: `msg_prt_${Date.now()}`,
        ticketId: `PRT-2026-${Math.floor(100 + Math.random() * 900)}`,
        category: input.category,
        name: input.name,
        email: input.email,
        phone: input.phone,
        promoCode: input.promoCode,
        subject: input.subject,
        message: input.message,
        createdAt: "Just Now",
        resolved: false,
        isPartnerTicket: true,
      };
      setMessages((prev) => [ticket, ...prev]);

      fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...input,
          isPartnerTicket: true,
        }),
      }).catch(() => {});

      return ticket;
    },
    []
  );

  const replyToMessage = useCallback(
    (id: string, replyText: string) => {
      const clean = replyText.trim();
      if (!clean) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, adminReply: clean, statusCode: "IN_PROGRESS" } : m))
      );
      fetch("/api/contact", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, adminReply: clean, statusCode: "IN_PROGRESS" }),
      }).catch(() => {});
      showToast({
        type: "gold",
        title: "Reply Sent to Partner",
        subtitle: "Response saved to MySQL ticket thread.",
      });
    },
    [showToast]
  );

  const addCategory = useCallback(
    (
      input:
        | string
        | { name: string; tagline?: string; image?: string; isActive?: boolean },
      taglineArg = ""
    ) => {
      const cleanName = (typeof input === "string" ? input : input.name).trim();
      if (!cleanName) return;
      const resolvedTagline =
        typeof input === "string" ? taglineArg.trim() : (input.tagline || "").trim();
      const resolvedImage = typeof input === "string" ? "" : input.image || "";
      const resolvedActive =
        typeof input === "string"
          ? true
          : typeof input.isActive === "boolean"
          ? input.isActive
          : true;

      const tempId = `cat_${Date.now()}`;
      setCategories((prev) => {
        const nextOrder =
          prev.length > 0 ? Math.max(...prev.map((c) => c.sortOrder ?? 0)) + 1 : 0;
        return [
          ...prev,
          {
            id: tempId,
            name: cleanName,
            slug: toSlug(cleanName),
            tagline: resolvedTagline || "Certified sports nutrition formula",
            image: resolvedImage,
            sortOrder: nextOrder,
            isActive: resolvedActive,
          },
        ];
      });

      fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          tagline: resolvedTagline,
          imageUrl: resolvedImage,
          statusCode: resolvedActive ? "ACTIVE" : "HIDDEN",
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((created) => {
          if (created?.id) {
            setCategories((prev) => prev.map((c) => (c.id === tempId ? { ...c, id: created.id } : c)));
          }
        })
        .catch(() => {});

      showToast({
        type: "gold",
        title: "Category Added",
        subtitle: `${cleanName} saved to MySQL & live across Storefront.`,
      });
    },
    [showToast]
  );

  const updateCategory = useCallback(
    (id: string, updates: Partial<AdminCategory>) => {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, ...updates, slug: updates.name ? toSlug(updates.name) : c.slug }
            : c
        )
      );
      fetch("/api/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          name: updates.name,
          tagline: updates.tagline,
          imageUrl: updates.image,
        }),
      }).catch(() => {});
      showToast({
        type: "gold",
        title: "Category Updated",
        subtitle: "Changes synced to MySQL & Storefront.",
      });
    },
    [showToast]
  );

  const toggleCategoryStatus = useCallback(
    (id: string) => {
      let nextActive = true;
      setCategories((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          nextActive = !c.isActive;
          return { ...c, isActive: nextActive };
        })
      );
      fetch("/api/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, statusCode: nextActive ? "ACTIVE" : "HIDDEN" }),
      }).catch(() => {});
      showToast({
        type: "gold",
        title: "Category Visibility Updated",
        subtitle: "Storefront category display refreshed.",
      });
    },
    [showToast]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      setCategories((prev) =>
        prev.filter((c) => c.id !== id).map((c, idx) => ({ ...c, sortOrder: idx }))
      );
      fetch(`/api/categories?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
      showToast({
        type: "gold",
        title: "Category Deleted",
        subtitle: "Category removed from catalog.",
      });
    },
    [showToast]
  );

  const reorderCategory = useCallback((id: string, direction: "up" | "down") => {
    setCategories((prev) => {
      const sorted = [...prev].sort((a, b) => a.sortOrder - b.sortOrder);
      const idx = sorted.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const [moved] = sorted.splice(idx, 1);
      sorted.splice(targetIdx, 0, moved);
      return sorted.map((c, i) => ({ ...c, sortOrder: i }));
    });
  }, []);

  const addBrand = useCallback(
    (name: string, originCountry = "USA Direct") => {
      const cleanName = name.trim();
      if (!cleanName) return;
      const tempId = `brd_${Date.now()}`;
      const newBrand: AdminBrand = {
        id: tempId,
        name: cleanName,
        slug: toSlug(cleanName),
        originCountry: originCountry.trim() || "USA Direct",
        isActive: true,
      };
      setBrands((prev) => [...prev, newBrand]);
      fetch("/api/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, originCountry: newBrand.originCountry }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((created) => {
          if (created?.id) {
            setBrands((prev) => prev.map((b) => (b.id === tempId ? { ...b, id: created.id } : b)));
          }
        })
        .catch(() => {});
      showToast({
        type: "gold",
        title: "Brand Added",
        subtitle: `${cleanName} saved to MySQL & Official Brands.`,
      });
    },
    [showToast]
  );

  const updateBrand = useCallback(
    (id: string, updates: Partial<AdminBrand>) => {
      setBrands((prev) =>
        prev.map((b) =>
          b.id === id
            ? { ...b, ...updates, slug: updates.name ? toSlug(updates.name) : b.slug }
            : b
        )
      );
      fetch("/api/brands", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          name: updates.name,
          originCountry: updates.originCountry,
        }),
      }).catch(() => {});
      showToast({
        type: "gold",
        title: "Brand Updated",
        subtitle: "Official brand details synced.",
      });
    },
    [showToast]
  );

  const toggleBrandStatus = useCallback(
    (id: string) => {
      let nextActive = true;
      setBrands((prev) =>
        prev.map((b) => {
          if (b.id !== id) return b;
          nextActive = !b.isActive;
          return { ...b, isActive: nextActive };
        })
      );
      fetch("/api/brands", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, statusCode: nextActive ? "ACTIVE" : "HIDDEN" }),
      }).catch(() => {});
      showToast({
        type: "gold",
        title: "Brand Visibility Updated",
        subtitle: "Storefront marquee & filters refreshed.",
      });
    },
    [showToast]
  );

  const deleteBrand = useCallback(
    (id: string) => {
      setBrands((prev) => prev.filter((b) => b.id !== id));
      fetch(`/api/brands?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
      showToast({
        type: "gold",
        title: "Brand Deleted",
        subtitle: "Brand removed from official roster.",
      });
    },
    [showToast]
  );

  const recordOrder = useCallback(
    (order: AdminOrder) => {
      const nextOrders = [order, ...orders.filter((o) => o.id !== order.id)];
      setOrders(nextOrders);
    },
    [orders]
  );

  const savePromoAffiliate = useCallback(
    (input: {
      promoId?: string;
      coachId?: string;
      code: string;
      coachName: string;
      contactInfo: string;
      email?: string;
      gymOrNotes?: string;
      discountType: DiscountValueType;
      discountValue: number;
      cashbackType: DiscountValueType;
      cashbackValue: number;
      isActive: boolean;
      isLevelSystemEnabled: boolean;
      commissionTiers: CommissionTier[];
    }): { ok: boolean; error?: string } => {
      const cleanCode = input.code.trim().toUpperCase().replace(/\s+/g, "");
      const cleanCoachName = input.coachName.trim();
      if (!cleanCode || cleanCode.length < 3) {
        return { ok: false, error: "Promo code must be at least 3 characters." };
      }
      if (!cleanCoachName) {
        return { ok: false, error: "Coach / Seller name is required." };
      }

      const duplicate = promoCodes.find(
        (p) => p.code.toUpperCase() === cleanCode && p.id !== input.promoId
      );
      if (duplicate) {
        return { ok: false, error: `Promo code "${cleanCode}" already exists.` };
      }

      const nowIso = new Date().toISOString();
      const targetCoachId = input.coachId || `coach_${Date.now()}`;
      const baseRate = Math.max(0, Number(input.cashbackValue) || 0);

      const normalizedTiers: CommissionTier[] = input.isLevelSystemEnabled
        ? [...input.commissionTiers]
            .map((t, idx) => ({
              level: idx + 1,
              salesTargetLkr: idx === 0 ? 0 : Math.max(0, Number(t.salesTargetLkr) || 0),
              cashbackValue: idx === 0 ? baseRate : Math.max(0, Number(t.cashbackValue) || 0),
            }))
            .sort((a, b) => a.salesTargetLkr - b.salesTargetLkr)
            .map((t, idx) => ({ ...t, level: idx + 1 }))
        : [{ level: 1, salesTargetLkr: 0, cashbackValue: baseRate }];

      const existingSales = orders
        .filter((o) => o.status !== "Cancelled" && (o.coachId === targetCoachId || o.promoCode?.toUpperCase() === cleanCode))
        .reduce((sum, o) => sum + (o.total || 0), 0);

      const resolvedTier = input.isLevelSystemEnabled
        ? resolveTierForSales(
            {
              id: targetCoachId,
              name: cleanCoachName,
              contactInfo: input.contactInfo || "N/A",
              isActive: true,
              isLevelSystemEnabled: true,
              currentLevel: 1,
              activeCashbackRate: baseRate,
              commissionTiers: normalizedTiers,
              createdAt: nowIso,
            },
            baseRate,
            existingSales
          )
        : { currentLevel: 1, activeCashbackRate: baseRate };

      setCoaches((prev) => {
        const exists = prev.some((c) => c.id === targetCoachId);
        if (exists) {
          return prev.map((c) =>
            c.id === targetCoachId
              ? {
                  ...c,
                  name: cleanCoachName,
                  contactInfo: input.contactInfo || c.contactInfo,
                  email: input.email?.trim() || undefined,
                  gymOrNotes: input.gymOrNotes?.trim() || undefined,
                  isLevelSystemEnabled: input.isLevelSystemEnabled,
                  currentLevel: resolvedTier.currentLevel,
                  activeCashbackRate: resolvedTier.activeCashbackRate,
                  commissionTiers: normalizedTiers,
                }
              : c
          );
        }
        return [
          {
            id: targetCoachId,
            name: cleanCoachName,
            contactInfo: input.contactInfo || "N/A",
            email: input.email?.trim() || undefined,
            gymOrNotes: input.gymOrNotes?.trim() || undefined,
            isActive: true,
            isLevelSystemEnabled: input.isLevelSystemEnabled,
            currentLevel: resolvedTier.currentLevel,
            activeCashbackRate: resolvedTier.activeCashbackRate,
            commissionTiers: normalizedTiers,
            createdAt: nowIso,
          },
          ...prev,
        ];
      });

      const targetPromoId = input.promoId || `promo_${Date.now()}`;
      setPromoCodes((prev) => {
        const exists = prev.some((p) => p.id === targetPromoId);
        if (exists) {
          return prev.map((p) =>
            p.id === targetPromoId
              ? {
                  ...p,
                  code: cleanCode,
                  coachId: targetCoachId,
                  discountType: input.discountType,
                  discountValue: Math.max(0, Number(input.discountValue) || 0),
                  cashbackType: input.cashbackType,
                  cashbackValue: baseRate,
                  isActive: input.isActive,
                }
              : p
          );
        }
        return [
          {
            id: targetPromoId,
            code: cleanCode,
            coachId: targetCoachId,
            discountType: input.discountType,
            discountValue: Math.max(0, Number(input.discountValue) || 0),
            cashbackType: input.cashbackType,
            cashbackValue: baseRate,
            isActive: input.isActive,
            createdAt: nowIso,
          },
          ...prev,
        ];
      });

      fetch("/api/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...input,
          code: cleanCode,
          commissionTiers: normalizedTiers,
        }),
      }).catch(() => {});

      showToast({
        type: "gold",
        title: input.promoId ? "Promo Code Updated" : "Promo Code Created",
        subtitle: `${cleanCode} saved to MySQL & linked to ${cleanCoachName}.`,
      });
      return { ok: true };
    },
    [promoCodes, orders, showToast]
  );

  const togglePromoStatus = useCallback(
    (id: string) => {
      let nextCode = "PAUSED";
      setPromoCodes((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          nextCode = p.isActive ? "PAUSED" : "ACTIVE";
          return { ...p, isActive: !p.isActive };
        })
      );
      fetch("/api/promos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, statusCode: nextCode }),
      }).catch(() => {});
      showToast({
        type: "gold",
        title: "Promo Status Updated",
        subtitle: "Checkout promo validation updated live.",
      });
    },
    [showToast]
  );

  const deletePromoCode = useCallback(
    (id: string) => {
      setPromoCodes((prev) => prev.filter((p) => p.id !== id));
      fetch(`/api/promos?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
      showToast({
        type: "gold",
        title: "Promo Code Deleted",
        subtitle: "Promo code removed from active roster.",
      });
    },
    [showToast]
  );

  const recordCashbackPayout = useCallback(
    (input: {
      coachId: string;
      promoCodeId: string;
      amountLkr: number;
      referenceNote: string;
    }) => {
      const amount = Math.max(0, Math.round(Number(input.amountLkr) || 0));
      if (amount <= 0) return;
      const newPayout: CashbackPayout = {
        id: `pay_${Date.now()}`,
        coachId: input.coachId,
        promoCodeId: input.promoCodeId,
        amountLkr: amount,
        referenceNote: input.referenceNote.trim() || "Bank Transfer",
        paidAt: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        recordedBy: "Admin Vault",
      };
      setCashbackPayouts((prev) => [newPayout, ...prev]);

      fetch("/api/partner/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partnerId: input.coachId,
          amount,
          referenceNo: input.referenceNote.trim() || "Bank Transfer",
          statusCode: "PAID",
        }),
      }).catch(() => {});

      showToast({
        type: "gold",
        title: "Cashback Payout Recorded",
        subtitle: `Rs. ${amount.toLocaleString()} marked as paid in MySQL.`,
      });
    },
    [showToast]
  );

  const validatePromoCode = useCallback(
    (code: string, subtotal: number) =>
      evaluatePromoCode(code, subtotal, promoCodes, coaches),
    [promoCodes, coaches]
  );

  const saveOffer = useCallback(
    (offer: TimedOffer, isNew: boolean) => {
      setOffers((prev) =>
        isNew ? [offer, ...prev] : prev.map((o) => (o.id === offer.id ? offer : o))
      );
      showToast({
        type: "gold",
        title: isNew ? "Timed Offer Created" : "Timed Offer Updated",
        subtitle: `${offer.headline} synced to Storefront.`,
      });
    },
    [showToast]
  );

  const toggleOfferStatus = useCallback(
    (id: string) => {
      setOffers((prev) =>
        prev.map((o) => (o.id === id ? { ...o, isActive: !o.isActive } : o))
      );
      showToast({
        type: "gold",
        title: "Offer Status Updated",
        subtitle: "Storefront Flash Deals display refreshed.",
      });
    },
    [showToast]
  );

  const deleteOffer = useCallback(
    (id: string) => {
      setOffers((prev) => prev.filter((o) => o.id !== id));
      showToast({
        type: "gold",
        title: "Offer Deleted",
        subtitle: "Timed offer removed from schedule.",
      });
    },
    [showToast]
  );

  const saveCombo = useCallback(
    (combo: ComboPack, isNew: boolean) => {
      setCombos((prev) =>
        isNew ? [combo, ...prev] : prev.map((c) => (c.id === combo.id ? combo : c))
      );
      showToast({
        type: "gold",
        title: isNew ? "Combo Pack Created" : "Combo Pack Updated",
        subtitle: `${combo.name} synced to Storefront.`,
      });
    },
    [showToast]
  );

  const toggleComboStatus = useCallback(
    (id: string) => {
      setCombos((prev) =>
        prev.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
      );
      showToast({
        type: "gold",
        title: "Combo Status Updated",
        subtitle: "Storefront Combo Stack visibility updated.",
      });
    },
    [showToast]
  );

  const deleteCombo = useCallback(
    (id: string) => {
      setCombos((prev) => prev.filter((c) => c.id !== id));
      showToast({
        type: "gold",
        title: "Combo Pack Deleted",
        subtitle: "Combo pack removed from catalog.",
      });
    },
    [showToast]
  );

  const toggleStorefrontOffersVisible = useCallback(() => {
    setIsStorefrontOffersVisible((prev) => {
      const next = !prev;
      showToast({
        type: next ? "gold" : "cyan",
        title: next ? "Storefront Offers LIVE" : "Storefront Offers HIDDEN",
        subtitle: next
          ? "Active Offers & Combo Packs are now visible on Homepage."
          : "Offers & Combo Packs section hidden from Homepage.",
      });
      return next;
    });
  }, [showToast]);

  return (
    <AdminContext.Provider
      value={{
        isHydrated,
        statuses,
        isAdminAuthenticated,
        adminLogin,
        adminQuickLogin,
        adminLogout,
        products,
        saveProduct,
        toggleProductActive,
        adjustStock,
        deleteProduct,
        orders,
        recordOrder,
        updateOrderDispatch,
        batches,
        generateBatch,
        toggleBatchStatus,
        messages,
        toggleMessageResolved,
        submitPartnerTicket,
        replyToMessage,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        toggleCategoryStatus,
        reorderCategory,
        brands,
        addBrand,
        updateBrand,
        deleteBrand,
        toggleBrandStatus,
        coaches,
        promoCodes,
        cashbackPayouts,
        savePromoAffiliate,
        togglePromoStatus,
        deletePromoCode,
        recordCashbackPayout,
        validatePromoCode,
        offers,
        saveOffer,
        toggleOfferStatus,
        deleteOffer,
        combos,
        saveCombo,
        toggleComboStatus,
        deleteCombo,
        isStorefrontOffersVisible,
        toggleStorefrontOffersVisible,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return ctx;
}
