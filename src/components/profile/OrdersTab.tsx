"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  Truck,
  QrCode,
  ArrowRight,
  CreditCard,
  Banknote,
  RotateCcw,
  Eye,
  X,
  MapPin,
  Phone,
  User,
  Clock,
  CheckCircle2,
  Tag,
} from "lucide-react";
import { MOCK_PRODUCTS } from "@/data/mockProducts";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { VaultListSkeleton } from "@/components/ui/PremiumSkeletons";
import { useAuth } from "@/context/AuthContext";

interface OrderItemView {
  name: string;
  flavor: string;
  weight: string;
  variant: string;
  quantity: number;
  price: number;
  batchCode?: string;
  coverImage?: string | null;
}

interface OrderHistoryView {
  id: string;
  statusLabel: string;
  badgeColor: string;
  note?: string;
  location?: string;
  createdAt: string;
}

interface OrderView {
  id: string;
  date: string;
  placedAt: string;
  status: string;
  badgeColor?: string;
  subtotal: number;
  discountAmount: number;
  promoCode?: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentStatusColor?: string;
  courier: string;
  waybillNumber?: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  district: string;
  deliveryNote?: string;
  items: OrderItemView[];
  statusHistory: OrderHistoryView[];
}

export default function OrdersTab() {
  const { user } = useAuth();
  const { addToCart, openCart } = useCart();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<OrderView | null>(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch("/api/orders?myOrders=true", {
          cache: "no-store",
        });
        if (res.ok && alive) {
          const rows = await res.json();
          if (Array.isArray(rows)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setOrders(
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              rows.map((o: any) => ({
                id: o.orderNumber,
                date: new Date(o.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }),
                placedAt: new Date(o.createdAt).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                }),
                status: o.orderStatus?.label || "Order Placed",
                badgeColor: o.orderStatus?.badgeColor || "#38BDF8",
                subtotal: o.subtotalAmount ?? o.totalAmount ?? 0,
                discountAmount: o.discountAmount ?? 0,
                promoCode: o.promoCode?.code || undefined,
                total: o.totalAmount ?? 0,
                paymentMethod:
                  o.paymentMethod === "KOKO_3X"
                    ? "KOKO Pay (3 Monthly Installments)"
                    : o.paymentMethod === "COD"
                    ? "Cash on Delivery (COD)"
                    : "Debit / Credit Card",
                paymentStatus: o.paymentStatus?.label || "Pending",
                paymentStatusColor: o.paymentStatus?.badgeColor || "#E2C275",
                courier: o.courierName || "PromptX Courier",
                waybillNumber: o.waybillNumber || undefined,
                customerName: o.customerName || user?.name || "",
                customerPhone: o.customerPhone || "",
                deliveryAddress: o.deliveryAddress || "",
                city: o.city || "",
                district: o.district || "",
                deliveryNote: o.deliveryNote || undefined,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                items: (o.items || []).map((it: any) => {
                  const rawFlavor = String(it.flavor || "").trim();
                  const rawWeight = String(
                    it.weight || it.product?.weight || ""
                  ).trim();
                  const parts = [rawFlavor || "Standard"];
                  if (
                    rawWeight &&
                    !rawFlavor.toLowerCase().includes(rawWeight.toLowerCase())
                  ) {
                    parts.push(rawWeight);
                  }
                  return {
                    name: it.productName,
                    flavor: rawFlavor || "Standard",
                    weight: rawWeight,
                    variant: parts.join(" â€¢ "),
                    quantity: it.quantity,
                    price: it.unitPrice,
                    batchCode: it.batchCode || undefined,
                    coverImage: it.product?.coverImage || null,
                  };
                }),
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                statusHistory: (o.statusHistory || []).map((h: any) => ({
                  id: h.id,
                  statusLabel: h.toStatus?.label || "Status Updated",
                  badgeColor: h.toStatus?.badgeColor || "#E2C275",
                  note: h.note || undefined,
                  location: h.location || undefined,
                  createdAt: new Date(h.createdAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  }),
                })),
              }))
            );
          }
        }
      } catch {
        // ignore
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [user?.email, user?.name]);

  const handleReorder = (order: OrderView) => {
    order.items.forEach((orderItem) => {
      const matched =
        MOCK_PRODUCTS.find((p) =>
          orderItem.name
            .toLowerCase()
            .includes(p.name.split(" (")[0].toLowerCase())
        ) || MOCK_PRODUCTS[0];
      addToCart(matched, orderItem.quantity, orderItem.variant);
    });
    showToast({
      type: "gold",
      title: "Order Items Added to Cart",
      subtitle: `Items from order ${order.id} are ready in your cart.`,
      actionLabel: "VIEW CART â†’",
      onAction: () => openCart(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#141418] rounded-2xl border border-white/8 p-6 sm:p-8 shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/8 mb-6">
          <div>
            <h2 className="text-xl font-bold uppercase tracking-wider text-white font-heading">
              Order History &amp; Tracking
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              View your past supplement purchases, courier dispatches, and batch assay reports
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-[#E2C275] bg-[#1C1C22] border border-white/10 px-3 py-1 rounded-full">
            {orders.length} Orders Placed
          </span>
        </div>

        {loading ? (
          <VaultListSkeleton rows={3} />
        ) : orders.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Package className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm font-semibold text-zinc-300">
              No orders placed yet
            </p>
            <p className="text-xs text-zinc-500">
              Your supplement orders and tracking history will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="p-5 rounded-2xl bg-[#0E0E12] border border-white/8 hover:border-white/15 transition-all space-y-4 shadow-lg"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#18181D] border border-white/10 flex items-center justify-center text-[#E2C275]">
                      <Package className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold font-mono text-white tracking-wider">
                          {order.id}
                        </span>
                        {order.items.length > 1 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E2C275]/10 border border-[#E2C275]/30 text-[10px] font-bold uppercase tracking-wider text-[#E2C275]">
                            {order.items.length} Items
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-zinc-400 font-sans">
                        Placed on {order.date}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      style={{
                        borderColor: order.badgeColor
                          ? `${order.badgeColor}55`
                          : undefined,
                        color: order.badgeColor || undefined,
                      }}
                      className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/[0.04] border"
                    >
                      {order.status}
                    </span>

                    <span className="text-base font-extrabold text-white font-sans">
                      Rs. {order.total.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Items Preview */}
                <div className="space-y-2">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-300"
                    >
                      <div>
                        <p className="font-bold text-white font-heading text-sm">
                          {item.name}
                        </p>
                        <p className="text-zinc-400 text-[11px]">
                          {item.variant}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 self-start sm:self-auto">
                        <span className="text-zinc-400 font-mono">
                          Qty: {item.quantity}
                        </span>
                        <span className="font-mono text-white font-semibold">
                          Rs. {(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-white/6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-zinc-300">
                      <Truck className="w-3.5 h-3.5 text-[#E2C275]" />
                      <span>{order.courier}</span>
                    </div>
                    <div className="flex items-center gap-2 text-zinc-400 text-[11px]">
                      {order.paymentMethod.includes("KOKO") ? (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 text-[#A78BFA]">
                          KOKO
                        </span>
                      ) : order.paymentMethod.includes("Card") ? (
                        <CreditCard className="w-3 h-3 text-zinc-400" />
                      ) : (
                        <Banknote className="w-3 h-3 text-emerald-400" />
                      )}
                      <span>{order.paymentMethod}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-[#E2C275] bg-[#16161C] border border-[#E2C275]/35 hover:border-[#E2C275] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>VIEW ORDER</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReorder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>REORDER STACK</span>
                    </button>

                    <Link
                      href={`/track-order?id=${order.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-dark"
                    >
                      <Truck className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>TRACK SHIPMENT</span>
                    </Link>

                    <Link
                      href="/verify"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-sky-300 bg-sky-950/40 border border-sky-400/25 hover:border-sky-400/50 transition-colors"
                    >
                      <QrCode className="w-3.5 h-3.5 text-sky-400" />
                      <span>Verify Hologram</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Luxury Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[#111115] border border-white/12 shadow-[0_28px_72px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Modal Header */}
            <div className="shrink-0 px-6 py-4 bg-[#09090B] border-b border-white/10 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono text-base font-bold text-white tracking-wider">
                    {selectedOrder.id}
                  </span>
                  <span
                    style={{
                      borderColor: selectedOrder.badgeColor
                        ? `${selectedOrder.badgeColor}55`
                        : undefined,
                      color: selectedOrder.badgeColor || undefined,
                    }}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/[0.04] border"
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Placed on {selectedOrder.placedAt}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div
              data-lenis-prevent
              className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5 scrollbar-thin"
            >
              {/* All Ordered Supplements */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#E2C275]">
                  Ordered Supplements ({selectedOrder.items.length})
                </h3>
                <div className="space-y-2.5">
                  {selectedOrder.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-[#09090B] border border-white/8 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.coverImage ? (
                          <img
                            src={item.coverImage}
                            alt={item.name}
                            className="w-12 h-12 rounded-xl object-cover bg-[#16161C] border border-white/10 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#16161C] border border-white/10 flex items-center justify-center text-[#E2C275] shrink-0">
                            <Package className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-bold text-white truncate">
                            {item.name}
                          </p>
                          <div className="flex items-center gap-2 flex-wrap text-[11px] text-zinc-400">
                            <span>{item.variant}</span>
                            <span>â€¢</span>
                            <span className="font-mono text-zinc-300">
                              Qty: {item.quantity} Ã— Rs.{" "}
                              {item.price.toLocaleString()}
                            </span>
                          </div>
                          {item.batchCode && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-950/40 border border-sky-400/25 text-[10px] font-mono text-sky-300">
                              <QrCode className="w-3 h-3" />
                              {item.batchCode}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-sm font-bold font-mono text-white">
                          Rs. {(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment & Delivery Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Payment & Price Breakdown */}
                <div className="p-4 rounded-2xl bg-[#09090B] border border-white/8 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#E2C275]">
                    Payment &amp; Breakdown
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between text-zinc-400">
                      <span>Subtotal</span>
                      <span className="font-mono text-zinc-200">
                        Rs. {selectedOrder.subtotal.toLocaleString()}
                      </span>
                    </div>
                    {selectedOrder.discountAmount > 0 && (
                      <div className="flex items-center justify-between text-emerald-400">
                        <span className="inline-flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          Promo{" "}
                          {selectedOrder.promoCode
                            ? `(${selectedOrder.promoCode})`
                            : "Discount"}
                        </span>
                        <span className="font-mono">
                          - Rs. {selectedOrder.discountAmount.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-zinc-400 pt-1 border-t border-white/6">
                      <span>Method</span>
                      <span className="text-zinc-200 text-right">
                        {selectedOrder.paymentMethod}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-zinc-400">
                      <span>Payment Status</span>
                      <span
                        style={{
                          color: selectedOrder.paymentStatusColor || "#E2C275",
                        }}
                        className="font-bold uppercase text-[11px]"
                      >
                        {selectedOrder.paymentStatus}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-white/10">
                      <span className="font-bold text-white uppercase tracking-wider">
                        Total
                      </span>
                      <span className="text-base font-black font-mono text-[#E2C275]">
                        Rs. {selectedOrder.total.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Delivery & Courier */}
                <div className="p-4 rounded-2xl bg-[#09090B] border border-white/8 space-y-2.5 text-xs">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#E2C275]">
                    Delivery &amp; Courier
                  </h3>
                  <div className="flex items-center gap-2 text-zinc-200 font-semibold">
                    <User className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                    <span>{selectedOrder.customerName}</span>
                  </div>
                  {selectedOrder.customerPhone && (
                    <div className="flex items-center gap-2 text-zinc-400 font-mono">
                      <Phone className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span>{selectedOrder.customerPhone}</span>
                    </div>
                  )}
                  <div className="flex items-start gap-2 text-zinc-400 leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                    <span>
                      {selectedOrder.deliveryAddress}
                      {selectedOrder.city ? `, ${selectedOrder.city}` : ""}
                      {selectedOrder.district
                        ? `, ${selectedOrder.district}`
                        : ""}
                    </span>
                  </div>
                  {selectedOrder.deliveryNote && (
                    <p className="text-[11px] text-zinc-500 italic bg-[#111115] px-2.5 py-1.5 rounded-lg border border-white/6">
                      Note: {selectedOrder.deliveryNote}
                    </p>
                  )}
                  <div className="pt-2 border-t border-white/6 flex items-center justify-between text-zinc-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-[#E2C275]" />
                      {selectedOrder.courier}
                    </span>
                    <span className="font-mono text-[11px] text-[#38BDF8]">
                      {selectedOrder.waybillNumber || "Pending Dispatch"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Status Timeline */}
              {selectedOrder.statusHistory.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#09090B] border border-white/8 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#E2C275]">
                    Order Status Timeline
                  </h3>
                  <div className="space-y-3">
                    {selectedOrder.statusHistory.map((hist, idx) => (
                      <div key={hist.id} className="flex items-start gap-3">
                        <div className="flex flex-col items-center">
                          <CheckCircle2
                            style={{ color: hist.badgeColor }}
                            className="w-4 h-4 shrink-0 mt-0.5"
                          />
                          {idx < selectedOrder.statusHistory.length - 1 && (
                            <div className="w-[1px] h-5 bg-white/10 mt-1" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                          <div>
                            <span className="font-bold text-white">
                              {hist.statusLabel}
                            </span>
                            {hist.note && (
                              <p className="text-[11px] text-zinc-400">
                                {hist.note}
                              </p>
                            )}
                          </div>
                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 font-mono shrink-0">
                            <Clock className="w-3 h-3" />
                            {hist.createdAt}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="shrink-0 px-6 py-4 bg-[#09090B] border-t border-white/10 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => handleReorder(selectedOrder)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>REORDER ALL ITEMS</span>
              </button>
              <Link
                href={`/track-order?id=${selectedOrder.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-dark"
              >
                <Truck className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>TRACK SHIPMENT</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
