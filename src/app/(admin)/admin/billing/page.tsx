"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  Receipt,
  History,
  X,
  Tag,
  ShieldCheck,
  Layers,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useToast } from "@/context/ToastContext";
import { formatLKR, getKokoTotal } from "@/lib/pricing";

type OrderSource = "Walk-In Store" | "WhatsApp Order" | "Coach Referral";
type PosPaymentMethod = "Cash" | "Card" | "Bank Transfer" | "KOKO 3x";
type BillFormat = "80MM" | "A4";
type ManualDiscountType = "none" | "percentage" | "fixed_lkr";

interface BillLineItem {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  isCombo?: boolean;
}

interface SavedBill {
  invoiceNo: string;
  timestamp: string;
  customerName: string;
  phone: string;
  orderSource: OrderSource;
  paymentMethod: PosPaymentMethod;
  itemsCount: number;
  grandTotal: number;
}

export default function AdminBillingPosPage() {
  const { products, combos, validatePromoCode } = useAdmin();
  const { showToast } = useToast();

  // Invoice Counter & Saved Bills
  const [invoiceCounter, setInvoiceCounter] = useState(1042);
  const [recentBills, setRecentBills] = useState<SavedBill[]>([
    {
      invoiceNo: "INV-2026-1041",
      timestamp: "Nov 29, 2026 â€¢ 01:40 AM",
      customerName: "Kasun Perera",
      phone: "+94 77 412 9088",
      orderSource: "Walk-In Store",
      paymentMethod: "Card",
      itemsCount: 2,
      grandTotal: 44000,
    },
  ]);
  const [showRecentModal, setShowRecentModal] = useState(false);

  // Customer & Source
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Colombo 03");
  const [orderSource, setOrderSource] = useState<OrderSource>("Walk-In Store");

  // Quick Catalog Search & Bill Items
  const [catalogSearch, setCatalogSearch] = useState("");
  const [billItems, setBillItems] = useState<BillLineItem[]>([
    {
      id: products[0]?.id || "prod_1",
      name: products[0]?.name || "Gold Standard 100% Whey Isolate",
      unitPrice: products[0]?.price || 32500,
      quantity: 1,
    },
  ]);

  // Promo & Manual Discount
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [manualDiscType, setManualDiscType] =
    useState<ManualDiscountType>("none");
  const [manualDiscVal, setManualDiscVal] = useState<number>(0);

  // Payment & Change
  const [paymentMethod, setPaymentMethod] = useState<PosPaymentMethod>("Cash");
  const [cashTendered, setCashTendered] = useState<number>(35000);
  const [billFormat, setBillFormat] = useState<BillFormat>("80MM");

  const invoiceNo = `INV-2026-${invoiceCounter}`;
  const billDateStr = "Nov 29, 2026 â€¢ 03:05 AM";

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.batchCode || "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [products, catalogSearch]);

  const filteredCombos = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const active = combos.filter((c) => c.isActive);
    if (!q) return active;
    return active.filter((c) => c.name.toLowerCase().includes(q));
  }, [combos, catalogSearch]);

  const addLineItem = (
    id: string,
    name: string,
    unitPrice: number,
    isCombo = false
  ) => {
    setBillItems((prev) => {
      const existing = prev.find((i) => i.id === id);
      if (existing) {
        return prev.map((i) =>
          i.id === id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { id, name, unitPrice, quantity: 1, isCombo }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setBillItems((prev) =>
      prev
        .map((i) =>
          i.id === id ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const subtotal = billItems.reduce(
    (sum, i) => sum + i.unitPrice * i.quantity,
    0
  );

  const promoResult = appliedPromoCode
    ? validatePromoCode(appliedPromoCode, subtotal)
    : null;

  const promoDiscount =
    promoResult && promoResult.valid ? promoResult.discountAmount : 0;

  const manualDiscount =
    manualDiscType === "percentage"
      ? Math.round((subtotal * Math.min(100, Math.max(0, manualDiscVal))) / 100)
      : manualDiscType === "fixed_lkr"
      ? Math.min(subtotal, Math.max(0, Math.round(manualDiscVal)))
      : 0;

  const totalDiscount = Math.min(subtotal, promoDiscount + manualDiscount);
  const netBeforeGateway = Math.max(0, subtotal - totalDiscount);
  const grandTotal =
    paymentMethod === "KOKO 3x"
      ? getKokoTotal(netBeforeGateway)
      : netBeforeGateway;
  const cashChange =
    paymentMethod === "Cash" ? Math.max(0, cashTendered - grandTotal) : 0;

  const handleApplyPromo = () => {
    const res = validatePromoCode(promoInput, subtotal);
    if (res.valid && res.promo) {
      setAppliedPromoCode(res.promo.code);
      setPromoInput("");
      showToast({
        type: "gold",
        title: `Promo ${res.promo.code} Applied`,
        subtitle: `${res.discountLabel} applied to POS bill.`,
      });
    } else {
      showToast({
        type: "error",
        title: "Invalid Promo Code",
        subtitle: res.error || "Check active codes in Promo & Affiliates.",
      });
    }
  };

  const handleSaveAndClear = () => {
    if (billItems.length === 0) return;
    const saved: SavedBill = {
      invoiceNo,
      timestamp: billDateStr,
      customerName: customerName.trim() || "Walk-In Customer",
      phone: phone.trim() || "N/A",
      orderSource,
      paymentMethod,
      itemsCount: billItems.reduce((s, i) => s + i.quantity, 0),
      grandTotal,
    };
    setRecentBills((prev) => [saved, ...prev]);

    fetch("/api/pos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: customerName.trim() || "Walk-In Customer",
        customerPhone: phone.trim() || "N/A",
        city,
        orderSource,
        paymentMethod,
        promoCode: appliedPromoCode,
        subtotal,
        discountAmount: totalDiscount,
        totalAmount: grandTotal,
        items: billItems.map((i) => ({
          productId: i.isCombo ? undefined : i.id,
          name: i.name,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
      }),
    }).catch(() => {});

    setInvoiceCounter((c) => c + 1);
    setBillItems([]);
    setCustomerName("");
    setPhone("");
    setAppliedPromoCode(null);
    setManualDiscType("none");
    setManualDiscVal(0);
    showToast({
      type: "gold",
      title: `${invoiceNo} Saved`,
      subtitle: "Bill logged to Recent Printed Bills.",
    });
  };

  return (
    <div className="-m-4 sm:-m-6 lg:-m-8 h-[calc(100vh-4rem)] flex flex-col lg:flex-row overflow-hidden bg-[#09090B]">
      {/* Left Pane â€” Bill & Cart Builder */}
      <div
        data-lenis-prevent
        className="lg:w-7/12 h-full overflow-y-auto p-5 space-y-5 scrollbar-thin"
      >
        {/* Customer & Channel Info */}
        <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#d4af37]">
              1. Customer &amp; Order Channel
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              {invoiceNo}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name (Optional)"
              className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone / WhatsApp"
              className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
            />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
            />
            <select
              value={orderSource}
              onChange={(e) => setOrderSource(e.target.value as OrderSource)}
              className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
            >
              <option value="Walk-In Store">Walk-In Store</option>
              <option value="WhatsApp Order">WhatsApp Order</option>
              <option value="Coach Referral">Coach Referral</option>
            </select>
          </div>
        </div>

        {/* Quick Supplement & Combo Search */}
        <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              2. Quick Add Supplements &amp; Combos
            </span>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search supplement or combo..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
              />
            </div>
          </div>

          {/* Combo Quick Chips */}
          {filteredCombos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {filteredCombos.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    addLineItem(c.id, `${c.name} (Combo)`, c.bundlePrice, true)
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#d4af37]/10 border border-[#d4af37]/35 text-[11px] font-bold text-[#d4af37] hover:bg-[#d4af37]/20 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Layers className="w-3 h-3" />
                  <span>{c.name}</span>
                  <span className="font-mono">
                    ({formatLKR(c.bundlePrice, false)})
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Product Quick Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {filteredProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addLineItem(p.id, p.name, p.price)}
                className="p-2.5 rounded-lg bg-[#131318] border border-white/[0.08] hover:border-[#d4af37]/50 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-[#d4af37]">
                    {p.brand}
                  </div>
                  <div className="text-xs font-semibold text-white truncate">
                    {p.name}
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-zinc-200 shrink-0">
                  + {formatLKR(p.price, false)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Active Bill Items */}
        <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              3. Current Bill Items ({billItems.length})
            </span>
            <span className="text-xs font-mono font-bold text-[#d4af37]">
              Subtotal: {formatLKR(subtotal, false)}
            </span>
          </div>

          {billItems.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">
              Click any supplement or combo above to add it to the bill.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {billItems.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-white truncate">
                      {item.name}
                    </div>
                    <div className="font-mono text-[11px] text-zinc-400">
                      {formatLKR(item.unitPrice, false)} each
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      className="p-1 rounded bg-[#16161C] border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono font-bold text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="p-1 rounded bg-[#16161C] border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="w-24 text-right font-mono font-bold text-white shrink-0">
                    {formatLKR(item.unitPrice * item.quantity, false)}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setBillItems((prev) =>
                        prev.filter((i) => i.id !== item.id)
                      )
                    }
                    className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Promo Code, Discount & Payment Calculator */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Promo & Discount */}
          <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-white block">
              4. Promo Code &amp; Discount
            </span>

            {appliedPromoCode && promoResult?.valid ? (
              <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/35 text-xs flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-emerald-300">
                    {appliedPromoCode} ({promoResult.discountLabel})
                  </span>
                  {promoResult.coach && promoResult.cashbackAmount > 0 && (
                    <span className="block text-[10px] text-[#d4af37]">
                      Coach Cashback ({promoResult.coach.name}):{" "}
                      {formatLKR(promoResult.cashbackAmount, false)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setAppliedPromoCode(null)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Tag className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Coach code (e.g. COACH10)"
                    className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs font-mono uppercase text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-3 py-2 rounded-lg text-[11px] font-bold uppercase btn-lironfit-gold cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <select
                value={manualDiscType}
                onChange={(e) =>
                  setManualDiscType(e.target.value as ManualDiscountType)
                }
                className="px-2.5 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
              >
                <option value="none">No Manual Disc.</option>
                <option value="percentage">Custom (%)</option>
                <option value="fixed_lkr">Custom (LKR)</option>
              </select>
              <input
                type="number"
                min={0}
                disabled={manualDiscType === "none"}
                value={manualDiscType === "none" ? 0 : manualDiscVal}
                onChange={(e) => setManualDiscVal(Number(e.target.value))}
                className="px-2.5 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs font-mono text-white disabled:opacity-40 focus:outline-none focus:border-[#d4af37]"
              />
            </div>
          </div>

          {/* Payment & Balance Calculator */}
          <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-white block">
              5. Payment &amp; Balance
            </span>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                ["Cash", "Card", "Bank Transfer", "KOKO 3x"] as PosPaymentMethod[]
              ).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`py-2 px-2.5 rounded-lg text-[11px] font-bold uppercase cursor-pointer ${
                    paymentMethod === m
                      ? "btn-lironfit-gold"
                      : "btn-lironfit-dark"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {paymentMethod === "Cash" && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                    Cash Tendered (LKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cashTendered}
                    onChange={(e) => setCashTendered(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#16161C] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>
                <div className="p-2 rounded-lg bg-[#16161C] border border-emerald-500/30">
                  <span className="text-[10px] text-emerald-300 uppercase block">
                    Change / Balance
                  </span>
                  <span className="text-sm font-mono font-black text-emerald-400">
                    {formatLKR(cashChange, false)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Pane â€” Live Printable Bill Preview */}
      <div className="lg:w-5/12 h-full flex flex-col bg-[#0e0e12] border-t lg:border-t-0 lg:border-l border-white/[0.08]">
        {/* Top Format Toggle & Recent Bills */}
        <div className="shrink-0 px-4 py-3 bg-[#121217] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBillFormat("80MM")}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase cursor-pointer ${
                billFormat === "80MM" ? "btn-lironfit-gold" : "btn-lironfit-dark"
              }`}
            >
              80MM THERMAL RECEIPT
            </button>
            <button
              type="button"
              onClick={() => setBillFormat("A4")}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase cursor-pointer ${
                billFormat === "A4" ? "btn-lironfit-gold" : "btn-lironfit-dark"
              }`}
            >
              A4 LUXURY INVOICE
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowRecentModal(true)}
            className="px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase btn-lironfit-dark inline-flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Bills ({recentBills.length})</span>
          </button>
        </div>

        {/* Scrollable White Receipt/Invoice Preview */}
        <div
          data-lenis-prevent
          className="flex-1 min-h-0 overflow-y-auto p-5 flex justify-center items-start bg-[#09090B]/60 scrollbar-thin"
        >
          <div
            id="printable-bill"
            className={`bg-white text-zinc-900 rounded-xl shadow-2xl border border-zinc-200 ${
              billFormat === "80MM"
                ? "w-[320px] p-5 font-mono text-[11px]"
                : "w-full max-w-[520px] p-7 font-sans text-xs"
            }`}
          >
            {/* Header */}
            <div className="text-center pb-3 border-b-2 border-dashed border-zinc-300">
              <div className="font-heading text-2xl font-black tracking-wider text-zinc-950">
                LIRONFIT<span className="text-[#B08922]">.LK</span>
              </div>
              <p className="text-[10px] text-zinc-600 uppercase tracking-widest mt-0.5">
                Official Sports Nutrition Vault Â· Colombo 03
              </p>
              <p className="text-[10px] text-zinc-500">
                Hotline: +94 11 234 5678 Â· lironfit.lk
              </p>
            </div>

            {/* Invoice Meta */}
            <div className="py-3 border-b border-dashed border-zinc-300 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-zinc-500">Invoice No:</span>
                <span className="font-bold text-zinc-950">{invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Date &amp; Time:</span>
                <span>{billDateStr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Channel:</span>
                <span>{orderSource}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Customer:</span>
                <span className="font-semibold">
                  {customerName.trim() || "Walk-In Customer"}
                </span>
              </div>
              {phone.trim() && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Phone:</span>
                  <span>{phone}</span>
                </div>
              )}
            </div>

            {/* Items */}
            <div className="py-3 border-b border-dashed border-zinc-300 space-y-2">
              <div className="flex justify-between font-bold text-[10px] uppercase text-zinc-500">
                <span>Item</span>
                <span>Total</span>
              </div>
              {billItems.length === 0 ? (
                <p className="text-center text-zinc-400 py-2">No items</p>
              ) : (
                billItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-start gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-zinc-900">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        {item.quantity} Ã— {formatLKR(item.unitPrice, false)}
                      </div>
                    </div>
                    <span className="font-bold text-zinc-950 shrink-0">
                      {formatLKR(item.unitPrice * item.quantity, false)}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Totals */}
            <div className="py-3 border-b border-dashed border-zinc-300 space-y-1">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>{formatLKR(subtotal, false)}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>
                    Discount {appliedPromoCode ? `(${appliedPromoCode})` : ""}
                  </span>
                  <span>-{formatLKR(totalDiscount, false)}</span>
                </div>
              )}
              {paymentMethod === "KOKO 3x" && (
                <div className="flex justify-between text-zinc-600">
                  <span>KOKO Convenience Fee (9%)</span>
                  <span>+{formatLKR(grandTotal - netBeforeGateway, false)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-zinc-950 pt-1.5 border-t border-zinc-200">
                <span>GRAND TOTAL</span>
                <span>{formatLKR(grandTotal, false)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-zinc-600 pt-1">
                <span>Payment Method:</span>
                <span className="font-bold">{paymentMethod}</span>
              </div>
              {paymentMethod === "Cash" && (
                <>
                  <div className="flex justify-between text-[11px] text-zinc-600">
                    <span>Cash Tendered:</span>
                    <span>{formatLKR(cashTendered, false)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-zinc-900">
                    <span>Balance / Change:</span>
                    <span>{formatLKR(cashChange, false)}</span>
                  </div>
                </>
              )}
            </div>

            {/* QR Verification Footer */}
            <div className="pt-3 text-center space-y-1 text-[10px] text-zinc-600">
              <div className="inline-flex items-center gap-1 font-bold text-zinc-900">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B08922]" />
                <span>100% AUTHENTIC BATCH SEALED</span>
              </div>
              <p>Verify your supplement QR batch at lironfit.lk/verify</p>
              <p className="text-[9px] text-zinc-400">
                Thank you for training with LironFit.lk!
              </p>
            </div>
          </div>
        </div>

        {/* Pinned Bottom Actions */}
        <div className="shrink-0 p-4 border-t border-white/[0.08] bg-[#121217] flex items-center gap-3">
          <button
            type="button"
            disabled={billItems.length === 0}
            onClick={() => window.print()}
            className="flex-1 py-3 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>PRINT BILL</span>
          </button>

          <button
            type="button"
            disabled={billItems.length === 0}
            onClick={handleSaveAndClear}
            className="px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-dark inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>SAVE &amp; CLEAR BILL</span>
          </button>
        </div>
      </div>

      {/* Recent Printed Bills Modal */}
      {showRecentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg bg-[#111115] border border-[#d4af37]/35 rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#131318]">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#d4af37]" />
                <h3 className="text-base font-black uppercase tracking-wider text-white font-heading">
                  Recent Printed Bills ({recentBills.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRecentModal(false)}
                className="p-1.5 rounded-lg bg-[#16161C] text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              data-lenis-prevent
              className="max-h-80 overflow-y-auto p-4 space-y-2.5 scrollbar-thin"
            >
              {recentBills.map((b) => (
                <div
                  key={b.invoiceNo}
                  className="p-3.5 rounded-xl bg-[#16161C] border border-white/8 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-mono font-bold text-[#d4af37]">
                      {b.invoiceNo}
                    </div>
                    <div className="text-white font-semibold mt-0.5">
                      {b.customerName} â€¢ {b.orderSource}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {b.timestamp} â€¢ {b.itemsCount} items â€¢ {b.paymentMethod}
                    </div>
                  </div>
                  <span className="font-mono font-black text-white text-sm">
                    {formatLKR(b.grandTotal, false)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
