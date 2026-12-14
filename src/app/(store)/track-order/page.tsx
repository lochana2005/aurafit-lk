"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Truck, ChevronRight, RotateCw, MapPin, ShieldCheck } from "lucide-react";
import TrackingSearchBox from "@/components/track-order/TrackingSearchBox";
import OrderTrackingResult from "@/components/track-order/OrderTrackingResult";
import {
  lookupTrackedOrder,
  TrackedOrderRecord,
  OrderDeliveryStatus,
} from "@/data/orderTrackingRegistry";
import { MOCK_PRODUCTS } from "@/data/mockProducts";

function mapOrderStatusToDelivery(codeOrLabel: string): { status: OrderDeliveryStatus; stepIdx: number } {
  const c = codeOrLabel.toUpperCase();
  if (c === "DELIVERED" || c.includes("DELIVERED")) return { status: "Delivered", stepIdx: 4 };
  if (c === "OUT_FOR_DELIVERY" || c.includes("OUT FOR DELIVERY")) return { status: "Out for Delivery", stepIdx: 3 };
  if (c === "IN_TRANSIT" || c === "HANDED_TO_COURIER" || c.includes("TRANSIT") || c.includes("COURIER"))
    return { status: "In Transit", stepIdx: 3 };
  if (c === "PACKED_QR_SEALED" || c.includes("PACKED")) return { status: "QR Hologram Sealed", stepIdx: 2 };
  return { status: "Order Confirmed", stepIdx: 1 };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapApiOrderToTracked(o: any): TrackedOrderRecord {
  const { status, stepIdx } = mapOrderStatusToDelivery(o.orderStatus?.code || o.orderStatus?.label || "ORDER_PLACED");
  const historyRows = Array.isArray(o.statusHistory) ? o.statusHistory : [];

  return {
    orderId: o.orderNumber,
    customerName: o.customerName || "LironFit Customer",
    phone: o.customerPhone || "+94 77 000 0000",
    email: o.customerEmail || "",
    deliveryAddress: o.deliveryAddress || "",
    city: o.city || "Colombo",
    district: o.district || "Colombo",
    status,
    currentStepIndex: stepIdx,
    courierPartner: o.courierName || "PromptX Courier",
    waybillNumber: o.waybillNumber || "Pending Assignment",
    estimatedDelivery: o.estimatedArrival || "Within 24â€“48 Hours",
    paymentMethod:
      o.paymentMethod === "KOKO_3X"
        ? "KOKO 3x"
        : o.paymentMethod === "COD"
        ? "Cash on Delivery"
        : "Card",
    paymentStatus:
      o.paymentStatus?.code === "KOKO_INSTALLMENT_ACTIVE"
        ? "KOKO Active"
        : o.paymentStatus?.code === "PENDING"
        ? "Pending COD"
        : "Paid",
    total: Number(o.totalAmount) || 0,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: (o.items || []).map((it: any) => ({
      product: it.product
        ? {
            id: it.product.id,
            slug: it.product.slug,
            name: it.productName || it.product.name,
            brand: it.product.brand?.name || "LironFit",
            category: it.product.category?.name || "Whey Protein",
            goal: it.product.trainingGoal || "Muscle Gain",
            price: it.unitPrice,
            weight: it.weight || it.product.weight || "",
            weightOrServings: it.weight || it.product.weight || "",
            flavors: [],
            inStock: true,
            verifiedBatch: true,
            rating: 4.9,
            reviewsCount: 50,
            image: it.product.coverImage || MOCK_PRODUCTS[0].image,
          }
        : MOCK_PRODUCTS[0],
      flavorOrVariant: it.flavor || "Standard",
      quantity: it.quantity || 1,
      price: it.unitPrice || 0,
      batchNumber: it.batchCode || "AF-QR-VERIFIED",
    })),
    timeline:
      historyRows.length > 0
        ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
          historyRows.map((h: any, idx: number) => ({
            id: h.id,
            timestamp: new Date(h.createdAt).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
            location: h.location || "Colombo 03 Flagship Vault",
            title: h.toStatus?.label || "Status Updated",
            description: h.note || "Shipment status updated in LironFit dispatch vault.",
            isCompleted: true,
            isCurrent: idx === historyRows.length - 1,
          }))
        : [
            {
              id: "tl_1",
              timestamp: new Date(o.createdAt).toLocaleDateString(),
              location: "Colombo 03 Flagship Vault",
              title: "Order Confirmed & Queued",
              description: "Order registered in LironFit dispatch system.",
              isCompleted: true,
              isCurrent: true,
            },
          ],
  };
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialId =
    searchParams.get("order") ||
    searchParams.get("orderNumber") ||
    searchParams.get("id") ||
    "";

  const [searchedId, setSearchedId] = useState(initialId);
  const [activeOrder, setActiveOrder] = useState<TrackedOrderRecord | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async (orderId: string) => {
    const cleanId = orderId.trim().toUpperCase();
    if (!cleanId) return;
    setSearchedId(cleanId);
    setIsLoading(true);
    setIsNotFound(false);
    setActiveOrder(null);

    let found: TrackedOrderRecord | null = null;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(cleanId)}`);
      if (res.ok) {
        const orderJson = await res.json();
        found = mapApiOrderToTracked(orderJson);
      }
    } catch {
      // fallback below
    }

    if (!found) {
      found = lookupTrackedOrder(cleanId);
    }

    setIsLoading(false);
    if (found) {
      setActiveOrder(found);
      setIsNotFound(false);
    } else {
      setIsNotFound(true);
    }
  };

  useEffect(() => {
    if (!initialId) return;
    const timer = setTimeout(() => {
      handleSearch(initialId);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialId]);

  const handleReset = () => {
    setActiveOrder(null);
    setIsNotFound(false);
    setSearchedId("");
  };

  return (
    <div className="space-y-8">
      <TrackingSearchBox
        onSearch={handleSearch}
        isLoading={isLoading}
        initialOrderId={initialId}
      />

      {(isLoading || activeOrder || isNotFound) && (
        <OrderTrackingResult
          order={activeOrder}
          searchedId={searchedId}
          isNotFound={isNotFound}
          isLoading={isLoading}
          onReset={handleReset}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/8 text-xs text-zinc-400">
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#111115] border border-white/6">
          <Truck className="w-4 h-4 text-sky-400 shrink-0" />
          <span>Islandwide 24â€“48h Delivery via PromptX &amp; Domex</span>
        </div>
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#111115] border border-white/6">
          <ShieldCheck className="w-4 h-4 text-[#E2C275] shrink-0" />
          <span>Tamper-Proof Insulated Supplement Packaging</span>
        </div>
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#111115] border border-white/6">
          <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Central Hub: Colombo 03 Importer Warehouse</span>
        </div>
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <div className="w-full min-h-screen bg-[#09090B] text-white">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-zinc-400 flex-wrap"
        >
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
          <span className="text-sky-300 font-semibold">Live Order Tracking</span>
        </nav>

        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-950/50 border border-sky-400/35 text-xs font-semibold text-sky-300 font-heading uppercase tracking-wider">
            <Truck className="w-3.5 h-3.5 text-sky-400" />
            <span>Live Islandwide Logistics</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-white font-heading">
            TRACK YOUR{" "}
            <span className="bg-gradient-to-r from-sky-400 via-[#E2C275] to-[#B08922] bg-clip-text text-transparent">
              ORDER
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Follow your genuine imported supplement shipment in real-time from our Colombo vault
            to your doorstep across all 25 districts in Sri Lanka.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="p-12 text-center text-zinc-500 flex items-center justify-center gap-2">
              <RotateCw className="w-5 h-5 animate-spin text-sky-400" />
              <span>Loading tracking portal...</span>
            </div>
          }
        >
          <TrackOrderContent />
        </Suspense>
      </div>
    </div>
  );
}
