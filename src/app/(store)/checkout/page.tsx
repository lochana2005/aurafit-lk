"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ShoppingBag, Lock, ChevronRight, MapPin, UserCheck, Plus, CheckCircle2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useAdmin, AdminOrder } from "@/context/AdminContext";
import CheckoutForm, { CheckoutFormData } from "@/components/checkout/CheckoutForm";
import PaymentSelector, { PaymentMethod } from "@/components/checkout/PaymentSelector";
import CheckoutSummary from "@/components/checkout/CheckoutSummary";
import OrderSuccess, { OrderConfirmationData } from "@/components/checkout/OrderSuccess";
import { getKokoTotal, getKokoInstallment } from "@/lib/pricing";

const FREE_SHIPPING_THRESHOLD = 25000;
const STANDARD_SHIPPING_FEE = 450;

interface SavedAddress {
  id: string;
  label?: string;
  fullName?: string;
  phone?: string;
  street?: string;
  address?: string;
  addressLine1?: string;
  addressLine2?: string | null;
  city: string;
  district: string;
  postalCode?: string | null;
  isDefault?: boolean;
}

function getAddressStreet(addr: SavedAddress): string {
  return addr.street || addr.addressLine1 || addr.address || "";
}

function formatLocalPhone(raw?: string | null): string {
  if (!raw) return "";
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length >= 11) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length >= 10) {
    digits = digits.slice(1);
  }
  if (digits.length === 9) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  return digits;
}

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user, isLoading: authLoading } = useAuth();
  const { showToast } = useToast();
  const { validatePromoCode, recordOrder } = useAdmin();

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [showRecipientForm, setShowRecipientForm] = useState(false);
  const [showManualAddressForm, setShowManualAddressForm] = useState(false);
  const [saveNewAddress, setSaveNewAddress] = useState(false);

  // Form State
  const [formData, setFormData] = useState<CheckoutFormData>({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    apartment: "",
    city: "",
    district: "",
    postalCode: "",
    notes: "",
  });

  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof CheckoutFormData | "whatsapp" | "whatsappConfirmed", string>>
  >({});

  // Payment Method State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");

  // Promo Code State
  const [appliedCode, setAppliedCode] = useState<string | null>(null);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [confirmedOrder, setConfirmedOrder] =
    useState<OrderConfirmationData | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [sameAsMobile, setSameAsMobile] = useState(false);
  const [whatsappConfirmed, setWhatsappConfirmed] = useState(false);
  const [whatsappPrefilled, setWhatsappPrefilled] = useState(false);

  // Auto-fill contact info & saved delivery address for logged-in users
  useEffect(() => {
    if (!user) return;

    setFormData((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name || "",
      email: prev.email || user.email || "",
      phone: prev.phone || formatLocalPhone(user.phone || user.whatsapp),
    }));

    const prefillWa = formatLocalPhone(user.whatsapp || user.phone);
    if (prefillWa) {
      setWhatsappNumber((prev) => prev || prefillWa);
      setWhatsappPrefilled(true);
      setWhatsappConfirmed(false);
    }

    let active = true;
    async function loadAddresses() {
      try {
        const res = await fetch("/api/profile/addresses", { cache: "no-store" });
        if (res.ok && active) {
          const data = await res.json();
          const list: SavedAddress[] = Array.isArray(data.addresses)
            ? data.addresses
            : Array.isArray(data)
            ? data
            : [];
          if (list.length > 0) {
            setSavedAddresses(list);
            const def = list.find((a) => a.isDefault) || list[0];
            setSelectedAddressId(def.id);
            setShowManualAddressForm(false);
            setFormData((prev) =>
              prev.address
                ? prev
                : {
                    ...prev,
                    address: getAddressStreet(def),
                    apartment: def.addressLine2 || "",
                    city: def.city || "",
                    district: def.district || "",
                    postalCode: def.postalCode || "",
                  }
            );
            return;
          }
        }
      } catch {
        // Fallback to recent order
      }

      try {
        if (!user?.email) return;
        const ordRes = await fetch(
          `/api/orders?email=${encodeURIComponent(user.email)}`,
          { cache: "no-store" }
        );
        if (ordRes.ok && active) {
          const ordData = await ordRes.json();
          const orders = Array.isArray(ordData.orders)
            ? ordData.orders
            : Array.isArray(ordData)
            ? ordData
            : [];
          if (orders.length > 0) {
            const latest = orders[0];
            setFormData((prev) =>
              prev.address
                ? prev
                : {
                    ...prev,
                    address: latest.shippingAddress || "",
                    city: latest.city || "",
                    district: latest.district || "",
                    postalCode: latest.postalCode || "",
                  }
            );
          }
        }
      } catch {
        // Ignore fallback errors
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, [user]);

  const handleSelectSavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setShowManualAddressForm(false);
    setFormData((prev) => ({
      ...prev,
      address: getAddressStreet(addr),
      apartment: addr.addressLine2 || "",
      city: addr.city || "",
      district: addr.district || "",
      postalCode: addr.postalCode || "",
    }));
  };

  const handleUseDifferentAddress = () => {
    setSelectedAddressId(null);
    setShowManualAddressForm(true);
    setFormData((prev) => ({
      ...prev,
      address: "",
      apartment: "",
      city: "",
      district: "",
      postalCode: "",
    }));
  };

  // Field change handler
  const handleFormChange = (field: keyof CheckoutFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Promo handlers
  const activePromoResult = appliedCode
    ? validatePromoCode(appliedCode, subtotal)
    : null;

  const appliedPromo =
    activePromoResult && activePromoResult.valid && activePromoResult.promo
      ? {
          code: activePromoResult.promo.code,
          discountLabel: activePromoResult.discountLabel,
        }
      : null;

  const handleApplyPromo = (code: string) => {
    const res = validatePromoCode(code, subtotal);
    if (res.valid && res.promo) {
      setAppliedCode(res.promo.code);
      showToast({
        type: "gold",
        title: `Promo ${res.promo.code} Unlocked`,
        subtitle: `${res.discountLabel} applied to your order.`,
      });
      return true;
    }
    showToast({
      type: "error",
      title: "Invalid Promo Code",
      subtitle: res.error || "Enter a valid promo code.",
    });
    return false;
  };

  const handleRemovePromo = () => {
    setAppliedCode(null);
  };

  // Delivery fee calculation
  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = isFreeShipping || subtotal === 0 ? 0 : STANDARD_SHIPPING_FEE;

  // Discount calculation
  const discountAmount =
    activePromoResult && activePromoResult.valid
      ? activePromoResult.discountAmount
      : 0;

  // Resolve effective checkout details (supports Saved Address Cards + Express Checkout)
  const getResolvedDetails = () => {
    const activeAddress =
      selectedAddressId && !showManualAddressForm
        ? savedAddresses.find((a) => a.id === selectedAddressId)
        : undefined;

    return {
      activeAddress,
      fullName: (formData.fullName || activeAddress?.fullName || user?.name || "").trim(),
      email: (formData.email || user?.email || "").trim(),
      phone: (
        formData.phone ||
        formatLocalPhone(activeAddress?.phone || user?.phone || user?.whatsapp) ||
        ""
      ).trim(),
      address: (activeAddress ? getAddressStreet(activeAddress) : formData.address).trim(),
      apartment: (activeAddress ? activeAddress.addressLine2 || "" : formData.apartment).trim(),
      city: (activeAddress?.city || formData.city).trim(),
      district: (activeAddress?.district || formData.district).trim(),
      postalCode: (activeAddress?.postalCode || formData.postalCode || "00000").trim(),
    };
  };

  // Form Validation
  const validateForm = () => {
    const resolved = getResolvedDetails();
    const errors: Partial<Record<keyof CheckoutFormData | "whatsapp" | "whatsappConfirmed", string>> = {};

    if (!resolved.fullName || resolved.fullName.length < 2) {
      errors.fullName = "Please enter your full name";
    }

    if (!resolved.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolved.email)) {
      errors.email = "Please enter a valid email address";
    }

    const cleanPhone = resolved.phone.replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 9) {
      errors.phone = "Please enter a valid 9-digit mobile number";
    }

    const activeWa = sameAsMobile ? resolved.phone : whatsappNumber;
    const cleanWa = activeWa.replace(/\D/g, "");
    const isValidWa =
      (cleanWa.length === 9 && cleanWa.startsWith("7")) ||
      (cleanWa.length === 10 && cleanWa.startsWith("07")) ||
      (cleanWa.length === 11 && cleanWa.startsWith("947"));

    if (!isValidWa) {
      errors.whatsapp = "Please enter a valid 9-digit Sri Lankan WhatsApp number (e.g. 77 123 4567)";
    } else if (!whatsappConfirmed) {
      errors.whatsappConfirmed = "Please confirm your active WhatsApp number for order alerts";
    }

    if (!resolved.address) {
      errors.address = "Please enter your delivery street address";
    }

    if (!resolved.city) {
      errors.city = "Please enter your city/town";
    }

    if (!resolved.district) {
      errors.district = "Please select your district";
    }

    setFormErrors(errors);
    const firstError = Object.values(errors)[0];
    if (firstError) {
      showToast({
        type: "error",
        title: "Missing Delivery Details",
        subtitle: firstError,
      });
    }
    return Object.keys(errors).length === 0;
  };

  // Order Submission Handler
  const handleSubmitOrder = async () => {
    if (!validateForm()) {
      window.scrollTo({ top: 100, behavior: "smooth" });
      return;
    }

    const resolved = getResolvedDetails();
    setIsSubmitting(true);

    const baseTotal = Math.max(0, subtotal - discountAmount + shippingFee);
    const isKoko = paymentMethod === "koko";
    const finalTotal = isKoko ? getKokoTotal(baseTotal) : baseTotal;
    const kokoInstallment = isKoko ? getKokoInstallment(baseTotal) : undefined;

    let orderRef = `ORD-${new Date().getFullYear()}-${Math.floor(
      100 + Math.random() * 899
    )}`;

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: resolved.fullName,
          customerPhone: resolved.phone,
          whatsappNumber: sameAsMobile ? resolved.phone : whatsappNumber,
          whatsappConfirmed: true,
          customerEmail: resolved.email,
          deliveryAddress: resolved.apartment
            ? `${resolved.address}, ${resolved.apartment}`
            : resolved.address,
          city: resolved.city,
          district: resolved.district,
          postalCode: resolved.postalCode,
          deliveryNote: formData.notes,
          paymentMethod:
            paymentMethod === "koko"
              ? "KOKO_3X"
              : paymentMethod === "cod"
              ? "COD"
              : "CARD",
          promoCode:
            activePromoResult && activePromoResult.valid
              ? activePromoResult.promo?.code
              : undefined,
          subtotal,
          deliveryFee: shippingFee,
          discountAmount,
          cashbackEarned:
            activePromoResult &&
            activePromoResult.valid &&
            activePromoResult.cashbackAmount > 0
              ? activePromoResult.cashbackAmount
              : 0,
          totalAmount: finalTotal,
          items: items.map((i) => ({
            productId: i.product.id,
            productName: i.product.name,
            flavor: i.selectedFlavor,
            weight: i.product.weight,
            quantity: i.quantity,
            unitPrice: i.product.price,
          })),
        }),
      });
      if (res.ok) {
        const createdOrder = await res.json();
        if (createdOrder.orderNumber) orderRef = createdOrder.orderNumber;
      }
    } catch {
      // ignore network error; local state still records
    }

    const orderData: OrderConfirmationData = {
      orderId: orderRef,
      customerName: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      address: formData.apartment
        ? `${formData.address}, ${formData.apartment}`
        : formData.address,
      city: formData.city,
      district: formData.district,
      paymentMethod,
      total: finalTotal,
      items: [...items],
      isKoko,
      kokoInstallment,
    };

    setConfirmedOrder(orderData);
    setOrderPlaced(true);
    setIsSubmitting(false);

    // Save placed order to localStorage & AdminContext for live tracking, profile & affiliate cashback
    const adminOrderRecord: AdminOrder = {
      id: orderRef,
      customerName: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      address: formData.apartment
        ? `${formData.address}, ${formData.apartment}`
        : formData.address,
      city: formData.city,
      district: formData.district,
      postalCode: formData.postalCode,
      notes: formData.notes,
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      paymentMethod:
        paymentMethod === "koko"
          ? "KOKO 3x"
          : paymentMethod === "cod"
          ? "COD"
          : "Card",
      total: finalTotal,
      status: "Order Placed",
      courier: "PromptX Courier",
      waybillNumber: "",
      estimatedArrival: "Within 24–48 Hours",
      itemsSummary: items
        .map((i) => `${i.product.name} × ${i.quantity}`)
        .join(" + "),
      items: items.map((i) => ({
        name: i.product.name,
        quantity: i.quantity,
        price: i.product.price,
        flavor: i.selectedFlavor,
      })),
      promoCodeId:
        activePromoResult && activePromoResult.valid
          ? activePromoResult.promo?.id
          : undefined,
      promoCode:
        activePromoResult && activePromoResult.valid
          ? activePromoResult.promo?.code
          : undefined,
      coachId:
        activePromoResult && activePromoResult.valid
          ? activePromoResult.promo?.coachId
          : undefined,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
      cashbackAmount:
        activePromoResult &&
        activePromoResult.valid &&
        activePromoResult.cashbackAmount > 0
          ? activePromoResult.cashbackAmount
          : undefined,
    };

    recordOrder(adminOrderRecord);

    try {
      const existing = localStorage.getItem("lironfit_orders");
      const parsed = existing ? JSON.parse(existing) : [];
      localStorage.setItem("lironfit_orders", JSON.stringify([adminOrderRecord, ...parsed]));
    } catch {
      // fallback
    }

    // Clear cart in state and local storage
    clearCart();

    showToast({
      type: "success",
      title: "Order Confirmed!",
      subtitle: `Reference ${orderRef} is queued for 24–48H express dispatch.`,
    });

    // Scroll to top to see confirmation
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="w-full min-h-screen bg-[#09090B] text-white">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* =========================================================================
            BREADCRUMBS
            ========================================================================= */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-zinc-400 mb-6 flex-wrap"
        >
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
          <Link href="/cart" className="hover:text-white transition-colors">
            Cart
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
          <span className="text-[#E2C275] font-semibold">Secure Checkout</span>
        </nav>

        {/* If Order Placed: Render Order Confirmation */}
        {orderPlaced && confirmedOrder ? (
          <OrderSuccess order={confirmedOrder} />
        ) : items.length === 0 ? (
          /* Empty Cart State */
          <div className="py-16 sm:py-24 text-center max-w-xl mx-auto">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-[#141418] border border-white/10 flex items-center justify-center mb-6 shadow-2xl relative">
              <ShoppingBag className="w-10 h-10 text-[#E2C275]" />
              <div className="absolute -inset-1 rounded-3xl bg-[#E2C275]/10 blur-xl -z-10" />
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-wider text-white font-heading">
              Your Cart is Empty
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 mb-8 leading-relaxed">
              There are no authentic supplements in your cart to checkout. Explore our
              curated vault of genuine protein, creatine, and pre-workouts.
            </p>

            <Link
              href="/shop"
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider text-[#09090B] bg-gradient-to-r from-[#E5C76B] via-[#C9A227] to-[#B08922] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-105 active:scale-95 transition-all font-heading"
            >
              <span>Return to Shop</span>
              <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
            </Link>
          </div>
        ) : (
          /* =========================================================================
              CHECKOUT FORM & SUMMARY 12-COLUMN GRID
              ========================================================================= */
          <div>
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/8 mb-8">
              <div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-white font-heading">
                  SECURE{" "}
                  <span className="bg-gradient-to-r from-[#E5C76B] via-[#C9A227] to-[#B08922] bg-clip-text text-transparent">
                    CHECKOUT
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Complete your order with genuine import verification and guaranteed
                  express courier dispatch.
                </p>
              </div>

              {/* Security Pill */}
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-950/40 border border-sky-400/30 text-sky-300 text-xs font-semibold self-start sm:self-auto">
                <Lock className="w-3.5 h-3.5 text-sky-400" />
                <span>256-BIT SSL ENCRYPTED</span>
              </div>
            </div>

            <div className="relative">
              {!authLoading && !user && (
                <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                  <div className="w-full max-w-md rounded-2xl bg-[#111115] border border-[#E2C275]/45 p-7 sm:p-8 text-center shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
                    <div className="w-12 h-12 rounded-2xl bg-[#E2C275]/15 border border-[#E2C275]/35 flex items-center justify-center mx-auto mb-4">
                      <Lock className="w-5 h-5 text-[#E2C275]" />
                    </div>
                    <h2 className="font-heading text-2xl font-extrabold uppercase tracking-wider text-white">
                      LOGIN FIRST
                    </h2>
                    <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                      Sign in to your LironFit Vault to complete your order and auto-load your saved delivery address.
                    </p>
                    <div className="mt-6 flex flex-col gap-3">
                      <Link
                        href="/login?redirect=/checkout"
                        className="w-full h-11 rounded-xl bg-gradient-to-r from-[#E2C275] to-[#C8A34E] text-[#09090B] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center hover:brightness-110 transition-all"
                      >
                        LOGIN TO CONTINUE
                      </Link>
                      <Link
                        href="/register?redirect=/checkout"
                        className="w-full h-11 rounded-xl bg-white/[0.04] border border-white/15 text-zinc-200 text-xs font-bold uppercase tracking-wider flex items-center justify-center hover:border-[#E2C275]/50 hover:text-[#E2C275] transition-colors"
                      >
                        CREATE AN ACCOUNT
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              <div
                className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start ${
                  !authLoading && !user
                    ? "blur-md pointer-events-none select-none opacity-35"
                    : ""
                }`}
              >
                {/* =========================================================================
                    LEFT COLUMN (7 COLS): CONTACT, DELIVERY & PAYMENT SELECTOR
                    ========================================================================= */}
                <div className="lg:col-span-7 space-y-6 order-2 lg:order-1 pb-24 lg:pb-12">
                  {/* Compact Account Strip for Logged-In Users */}
                  {user && (
                    <div className="rounded-xl bg-[#111115] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                        <UserCheck className="w-4 h-4 text-[#E2C275] shrink-0" />
                        <span className="font-semibold text-white">
                          Ordering as {formData.fullName || user.name}
                        </span>
                        <span className="text-zinc-500">•</span>
                        <span className="text-zinc-400">{formData.email || user.email}</span>
                        {formData.phone && (
                          <>
                            <span className="text-zinc-500">•</span>
                            <span className="text-zinc-400">+94 {formData.phone}</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowRecipientForm((prev) => !prev)}
                        className="text-xs font-bold uppercase tracking-wider text-[#E2C275] hover:text-[#F3DC9B] transition-colors cursor-pointer"
                      >
                        {showRecipientForm ? "Hide Recipient" : "Change Recipient"}
                      </button>
                    </div>
                  )}

                  {/* 1. SELECT DELIVERY ADDRESS */}
                  {user && savedAddresses.length > 0 && (
                    <div className="rounded-2xl bg-[#111115] border border-white/10 p-5 sm:p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#E2C275]" />
                          <h2 className="font-heading text-base sm:text-lg font-extrabold uppercase tracking-wider text-white">
                            1. Select Delivery Address
                          </h2>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {savedAddresses.map((addr) => {
                          const isSelected = selectedAddressId === addr.id && !showManualAddressForm;
                          const streetLine = getAddressStreet(addr);
                          return (
                            <button
                              key={addr.id}
                              type="button"
                              onClick={() => handleSelectSavedAddress(addr)}
                              className={`rounded-xl p-4 text-left border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                                isSelected
                                  ? "border-[#E2C275] bg-[#E2C275]/8"
                                  : "border-white/10 bg-[#09090B] hover:border-white/25"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 w-full">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#E2C275]">
                                    {addr.label || "HOME"}
                                  </span>
                                  {addr.isDefault && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#E2C275]/15 border border-[#E2C275]/35 text-[9px] font-bold uppercase tracking-wider text-[#E2C275]">
                                      DEFAULT
                                    </span>
                                  )}
                                </div>
                                {isSelected ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#E2C275] shrink-0" />
                                ) : (
                                  <span className="w-4 h-4 rounded-full border border-white/25 shrink-0" />
                                )}
                              </div>

                              <div className="text-xs text-zinc-300 space-y-0.5">
                                <p className="font-semibold text-white">
                                  {addr.fullName || formData.fullName || user.name}
                                </p>
                                {streetLine && <p className="text-zinc-300">{streetLine}</p>}
                                <p className="text-zinc-400">
                                  {[addr.city, addr.district].filter(Boolean).join(", ")}
                                </p>
                                {(addr.phone || formData.phone) && (
                                  <p className="text-zinc-500 pt-0.5">
                                    {addr.phone || `+94 ${formData.phone}`}
                                  </p>
                                )}
                              </div>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={handleUseDifferentAddress}
                          className={`rounded-xl p-4 text-left border border-dashed transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 min-h-[120px] ${
                            showManualAddressForm
                              ? "border-[#E2C275] bg-[#E2C275]/8 text-[#E2C275]"
                              : "border-white/20 bg-[#09090B]/60 text-zinc-400 hover:border-[#E2C275]/60 hover:text-[#E2C275]"
                          }`}
                        >
                          <Plus className="w-5 h-5" />
                          <span className="text-xs font-bold uppercase tracking-wider text-center">
                            + Deliver to a Different Address
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Manual Contact & Address Form (shown when guest, no saved addresses, Change Recipient, or Different Address) */}
                  {(!user || savedAddresses.length === 0 || showRecipientForm || showManualAddressForm) && (
                    <div className="space-y-4">
                      <CheckoutForm
                        formData={formData}
                        onChange={handleFormChange}
                        errors={formErrors}
                      />
                      {user && showManualAddressForm && (
                        <label className="flex items-center gap-2.5 px-1 text-xs text-zinc-300 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={saveNewAddress}
                            onChange={(e) => setSaveNewAddress(e.target.checked)}
                            className="w-4 h-4 rounded border-white/20 bg-[#09090B] accent-[#E2C275]"
                          />
                          <span>Save this address to my Vault for future express orders</span>
                        </label>
                      )}
                    </div>
                  )}

                  {/* Mandatory WhatsApp Number + Confirmation Checkbox */}
                  <div className="bg-[#111115] rounded-2xl border border-white/10 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider font-heading">
                          WhatsApp Order Alerts <span className="text-[#E2C275]">*</span>
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Order confirmation &amp; delivery alerts will be sent via Email &amp; WhatsApp
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={sameAsMobile}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setSameAsMobile(checked);
                            setWhatsappConfirmed(false);
                            if (checked) {
                              setWhatsappNumber(formData.phone);
                            }
                          }}
                          className="w-4 h-4 rounded border-white/20 bg-[#09090B] accent-[#E2C275]"
                        />
                        <span>Same as Mobile Number</span>
                      </label>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                          WhatsApp Number <span className="text-[#E2C275]">*</span>
                        </label>
                        {whatsappPrefilled && (
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#E2C275] bg-[#E2C275]/10 border border-[#E2C275]/25 px-2 py-0.5 rounded-full">
                            Saved from profile
                          </span>
                        )}
                      </div>
                      <div className="flex items-center rounded-xl bg-[#09090B] border border-white/12 focus-within:border-[#E2C275] overflow-hidden transition-colors">
                        <span className="px-3.5 py-3 text-sm font-mono font-bold text-[#E2C275] bg-white/[0.03] border-r border-white/10 select-none">
                          +94
                        </span>
                        <input
                          type="tel"
                          value={sameAsMobile ? formData.phone : whatsappNumber}
                          disabled={sameAsMobile}
                          onChange={(e) => {
                            setWhatsappNumber(e.target.value);
                            setWhatsappConfirmed(false);
                            setWhatsappPrefilled(false);
                          }}
                          placeholder="77 123 4567"
                          className="w-full px-3.5 py-3 bg-transparent text-sm text-white placeholder:text-zinc-600 focus:outline-none disabled:opacity-60"
                        />
                      </div>
                      {formErrors.whatsapp && (
                        <p className="text-xs text-red-400 mt-1.5">{formErrors.whatsapp}</p>
                      )}
                    </div>

                    <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#E2C275]/[0.06] border border-[#E2C275]/35 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={whatsappConfirmed}
                        onChange={(e) => setWhatsappConfirmed(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded border-[#E2C275]/50 bg-[#09090B] accent-[#E2C275] shrink-0"
                      />
                      <span className="text-xs text-zinc-200 leading-relaxed">
                        I confirm{" "}
                        <strong className="text-[#E2C275] font-mono">
                          +94 {(sameAsMobile ? formData.phone : whatsappNumber) || "7X XXX XXXX"}
                        </strong>{" "}
                        is my active WhatsApp number for order confirmation &amp; delivery alerts.
                      </span>
                    </label>
                    {formErrors.whatsappConfirmed && (
                      <p className="text-xs text-red-400">{formErrors.whatsappConfirmed}</p>
                    )}
                  </div>

                {/* Step 3: Payment Method */}
                <PaymentSelector
                  selectedMethod={paymentMethod}
                  onSelectMethod={setPaymentMethod}
                  subtotal={subtotal}
                />

                {/* Mobile-Only Final Checkout Bar */}
                <div className="lg:hidden rounded-2xl bg-[#111115] border border-[#E2C275]/35 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      TOTAL DUE
                    </span>
                    <span className="text-xl font-extrabold text-[#E2C275]">
                      Rs. {Math.max(0, subtotal + shippingFee - discountAmount).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleSubmitOrder}
                    className="w-full h-12 rounded-xl bg-gradient-to-r from-[#E2C275] to-[#C8A34E] text-[#09090B] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? "PROCESSING ORDER..." : "PLACE ORDER"}
                  </button>
                </div>
              </div>

              {/* =========================================================================
                  RIGHT COLUMN (5 COLS): STICKY ORDER SUMMARY
                  ========================================================================= */}
              <div className="lg:col-span-5 lg:sticky lg:top-40 lg:self-start order-1 lg:order-2">
                <CheckoutSummary
                  items={items}
                  subtotal={subtotal}
                  shipping={shippingFee}
                  discountAmount={discountAmount}
                  appliedPromo={appliedPromo}
                  onApplyPromo={handleApplyPromo}
                  onRemovePromo={handleRemovePromo}
                  selectedPaymentMethod={paymentMethod}
                  isSubmitting={isSubmitting}
                  onSubmitOrder={handleSubmitOrder}
                />
              </div>
            </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
