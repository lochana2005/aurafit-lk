"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, Truck, QrCode, ArrowRight, CreditCard, Banknote, RotateCcw } from "lucide-react";
import { MOCK_PRODUCTS } from "@/data/mockProducts";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";

interface OrderView {
  id: string;
  date: string;
  status: string;
  badgeColor?: string;
  total: number;
  paymentMethod: string;
  courier: string;
  items: Array<{
    name: string;
    variant: string;
    quantity: number;
    price: number;
    batchNumber: string;
  }>;
}

export default function OrdersTab() {
  const { user } = useAuth();
  const { addToCart, openCart } = useCart();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const url = user?.email
          ? `/api/orders?email=${encodeURIComponent(user.email)}`
          : "/api/orders";
        const res = await fetch(url);
        if (res.ok && alive) {
          const rows = await res.json();
          if (Array.isArray(rows)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setOrders(rows.map((o: any) => ({
              id: o.orderNumber,
              date: new Date(o.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              }),
              status: o.orderStatus?.label || "Order Placed",
              badgeColor: o.orderStatus?.badgeColor || "#38BDF8",
              total: o.totalAmount,
              paymentMethod:
                o.paymentMethod === "KOKO_3X"
                  ? "KOKO Pay (3 Monthly Installments)"
                  : o.paymentMethod === "COD"
                  ? "Cash on Delivery (COD)"
                  : "Debit / Credit Card",
              courier: o.courierName || "PromptX Courier",
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              items: (o.items || []).map((it: any) => ({
                name: it.productName,
                variant: `${it.flavor || "Standard"} • ${it.weight || ""}`,
                quantity: it.quantity,
                price: it.unitPrice,
                batchNumber: it.batchCode || "AF-QR-VERIFIED",
              })),
            })));
          }
        }
      } catch {
        // ignore
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => { alive = false; };
  }, [user?.email]);

  const handleReorder = (order: OrderView) => {
    order.items.forEach((orderItem) => {
      const matched =
        MOCK_PRODUCTS.find((p) =>
          orderItem.name.toLowerCase().includes(p.name.split(" (")[0].toLowerCase())
        ) || MOCK_PRODUCTS[0];
      addToCart(matched, orderItem.quantity, orderItem.variant);
    });
    showToast({
      type: "gold",
      title: "Order Items Added to Cart",
      subtitle: `Items from order ${order.id} are ready in your cart.`,
      actionLabel: "VIEW CART →",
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
          <div className="py-10 text-center text-xs text-zinc-500 uppercase tracking-widest animate-pulse">
            Loading orders from MySQL…
          </div>
        ) : orders.length === 0 ? (
          <div className="py-10 text-center text-sm text-zinc-400">
            No orders found yet.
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
                      <span className="text-sm font-bold font-mono text-white tracking-wider block">
                        {order.id}
                      </span>
                      <span className="text-xs text-zinc-400 font-sans">
                        Placed on {order.date}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      style={{
                        borderColor: order.badgeColor ? `${order.badgeColor}55` : undefined,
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
                        <p className="text-zinc-400 text-[11px]">{item.variant}</p>
                      </div>

                      <div className="flex items-center gap-3 self-start sm:self-auto">
                        <span className="text-zinc-400 font-mono">Qty: {item.quantity}</span>
                        <span className="font-mono text-white font-semibold">
                          Rs. {item.price.toLocaleString()}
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
                      onClick={() => handleReorder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider btn-aurafit-gold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>REORDER STACK</span>
                    </button>

                    <Link
                      href={`/track-order?id=${order.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider btn-aurafit-dark"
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
    </div>
  );
}
