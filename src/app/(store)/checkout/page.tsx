"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ShoppingBag, Lock, ChevronRight, MapPin } from "lucide-react";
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
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  district: string;
  postalCode?: string | null;
  isDefault?: boolean;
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
    Partial<Record<keyof CheckoutFormData, string>>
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

  // Auto-fill contact info & saved delivery address for logged-in users
  useEffect(() => {
    if (!user) return;

    setFormData((prev) => ({
      ...prev,
      fullName: prev.fullName || user.name || "",
      email: prev.email || user.email || "",
      phone: prev.phone || formatLocalPhone(user.phone || user.whatsapp),
    }));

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
            setFormData((prev) =>
              prev.address
                ? prev
                : {
                    ...prev,
                    address: def.addressLine1 || "",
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
    setFormData((prev) => ({
      ...prev,
      address: addr.addressLine1 || "",
      apartment: addr.addressLine2 || "",
      city: addr.city || "",
      district: addr.district || "",
      postalCode: addr.postalCode || "",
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
      subtitle: res.error || "Try code AURA10 or COACH10.",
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

  // Form Validation
  const validateForm = () => {
    const errors: Partial<Record<keyof CheckoutFormData, string>> = {};

    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      errors.fullName = "Please enter your full name";
    }

    if (
      !formData.email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      errors.email = "Please enter a valid email address";
    }

    const cleanPhone = formData.phone.replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 9) {
      errors.phone = "Please enter a valid 9-digit mobile number";
    }

    if (!formData.address.trim()) {
      errors.address = "Please enter your delivery street address";
    }

    if (!formData.city.trim()) {
      errors.city = "Please enter your city/town";
    }

    if (!formData.district) {
      errors.district = "Please select your district";
    }

    if (!formData.postalCode.trim()) {
      errors.postalCode = "Please enter your postal code";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Order Submission Handler
  const handleSubmitOrder = async () => {
    if (!validateForm()) {
      // Scroll to top of form
      window.scrollTo({ top: 100, behavior: "smooth" });
      return;
    }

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
          customerName: formData.fullName,
          customerPhone: formData.phone,
          customerEmail: formData.email,
          deliveryAddress: formData.apartment
            ? `${formData.address}, ${formData.apartment}`
            : formData.address,
          city: formData.city,
          district: formData.district,
          postalCode: formData.postalCode,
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
      const existing = localStorage.getItem("aurafit_orders");
      const parsed = existing ? JSON.parse(existing) : [];
      localStorage.setItem("aurafit_orders", JSON.stringify([adminOrderRecord, ...parsed]));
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
                      Sign in to your AuraFit Vault to complete your order and auto-load your saved delivery address.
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
                <div className="lg:col-span-7 space-y-8">
                  {savedAddresses.length > 0 && (
                    <div className="rounded-2xl bg-[#111115] border border-white/10 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E2C275] mb-3">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Saved Delivery Addresses</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {savedAddresses.map((addr) => {
                          const isSelected = selectedAddressId === addr.id;
                          return (
                            <button
                              key={addr.id}
                              type="button"
                              onClick={() => handleSelectSavedAddress(addr)}
                              className={`px-3 py-2 rounded-xl text-left text-xs border transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-[#E2C275]/15 border-[#E2C275] text-white"
                                  : "bg-[#09090B] border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                              }`}
                            >
                              <span className="font-bold block text-[11px] uppercase tracking-wider text-[#E2C275]">
                                {addr.label || "Saved Address"}
                              </span>
                              <span className="line-clamp-1">
                                {addr.addressLine1}, {addr.city}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Step 1 & 2: Contact Info & Delivery Address */}
                  <CheckoutForm
                    formData={formData}
                    onChange={handleFormChange}
                    errors={formErrors}
                  />

                {/* Step 3: Payment Method */}
                <PaymentSelector
                  selectedMethod={paymentMethod}
                  onSelectMethod={setPaymentMethod}
                  subtotal={subtotal}
                />
              </div>

              {/* =========================================================================
                  RIGHT COLUMN (5 COLS): STICKY ORDER SUMMARY
                  ========================================================================= */}
              <div className="lg:col-span-5 lg:sticky lg:top-40 lg:self-start">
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
