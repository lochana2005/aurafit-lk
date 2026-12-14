"use client";

import React, { useState } from "react";
import {
  X,
  Check,
  Layers,
  Calculator,
  Gift,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  Package,
  Plus,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useToast } from "@/context/ToastContext";
import { ComboPack, ComboCustomItem } from "@/data/offersSchema";
import { formatLKR } from "@/lib/pricing";
import MultiImageUploader from "@/components/admin/MultiImageUploader";

interface ComboFormModalProps {
  editingCombo: ComboPack | null;
  onClose: () => void;
  onSave: (combo: ComboPack, isNew: boolean) => void;
}

const CUSTOM_ITEM_PRESETS = [
  { name: "LironFit Shaker Bottle 700ml", costLkr: 850, retailValueLkr: 2500 },
  { name: "Heavy-Duty Lifting Straps", costLkr: 950, retailValueLkr: 2800 },
  { name: "LironFit Microfiber Gym Towel", costLkr: 650, retailValueLkr: 1800 },
];

export default function ComboFormModal({
  editingCombo,
  onClose,
  onSave,
}: ComboFormModalProps) {
  const { products } = useAdmin();
  const { showToast } = useToast();

  const [name, setName] = useState(editingCombo?.name || "");
  const [tagline, setTagline] = useState(editingCombo?.tagline || "");
  const [images, setImages] = useState<string[]>(() => {
    if (editingCombo?.galleryImages && editingCombo.galleryImages.length > 0) {
      return editingCombo.galleryImages;
    }
    if (editingCombo?.artworkImage) return [editingCombo.artworkImage];
    return ["/images/products/gold-standard-isolate.png"];
  });
  const [previewIdx, setPreviewIdx] = useState(0);
  const [failedPreviewMap, setFailedPreviewMap] = useState<
    Record<string, boolean>
  >({});

  const [productIds, setProductIds] = useState<string[]>(
    editingCombo?.productIds || products.slice(0, 1).map((p) => p.id)
  );
  const [customItems, setCustomItems] = useState<ComboCustomItem[]>(
    editingCombo?.customItems || []
  );

  // New custom item draft inputs
  const [itemName, setItemName] = useState("");
  const [itemCost, setItemCost] = useState("850");
  const [itemRetail, setItemRetail] = useState("2500");
  const [itemBadgeType, setItemBadgeType] = useState<
    "INCLUDED ITEM" | "FREE GIFT"
  >("FREE GIFT");

  // Pricing controls
  const selectedProducts = products.filter((p) => productIds.includes(p.id));
  const autoCost =
    selectedProducts.reduce((s, p) => s + (p.costPrice || 0), 0) +
    customItems.reduce((s, i) => s + (i.costLkr || 0), 0);
  const autoRegular =
    selectedProducts.reduce((s, p) => s + p.price, 0) +
    customItems.reduce((s, i) => s + (i.retailValueLkr || 0), 0);

  const [costOverride, setCostOverride] = useState<string>(
    typeof editingCombo?.costPriceOverride === "number"
      ? String(editingCombo.costPriceOverride)
      : ""
  );
  const [manualRegular, setManualRegular] = useState<number | null>(
    typeof editingCombo?.regularPrice === "number"
      ? editingCombo.regularPrice
      : null
  );
  const [bundlePrice, setBundlePrice] = useState<number>(
    editingCombo?.bundlePrice ?? 38500
  );

  const [showCountdown, setShowCountdown] = useState(
    editingCombo?.showCountdown ?? true
  );
  const [endDate, setEndDate] = useState(
    editingCombo?.endDate ? editingCombo.endDate.slice(0, 16) : "2026-12-03T23:59"
  );
  const [isActive, setIsActive] = useState(editingCombo?.isActive ?? true);

  const effectiveCost =
    costOverride.trim() !== "" ? Math.max(0, Number(costOverride) || 0) : autoCost;
  const effectiveRegular = manualRegular !== null ? manualRegular : autoRegular;
  const customerSavings = Math.max(0, effectiveRegular - bundlePrice);
  const comboNetProfit = bundlePrice - effectiveCost;
  const isProfitPos = comboNetProfit >= 0;

  const safePreviewIdx = images.length > 0 ? previewIdx % images.length : 0;
  const activePreviewSrc = images[safePreviewIdx] || "";

  const toggleProduct = (id: string) => {
    setProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddCustomItem = () => {
    const clean = itemName.trim();
    if (!clean) return;
    setCustomItems((prev) => [
      ...prev,
      {
        id: `citem_${Date.now()}`,
        name: clean,
        costLkr: Math.max(0, Number(itemCost) || 0),
        retailValueLkr: Math.max(0, Number(itemRetail) || 0),
        badgeType: itemBadgeType,
      },
    ]);
    setItemName("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast({
        type: "error",
        title: "Combo Name Required",
        subtitle: "Enter a title for this combo stack.",
      });
      return;
    }
    if (productIds.length + customItems.length < 2) {
      showToast({
        type: "error",
        title: "Add at Least 2 Items",
        subtitle: "Select at least 2 items (e.g. 1 Supplement + 1 Custom Item).",
      });
      return;
    }

    const payload: ComboPack = {
      id: editingCombo?.id || `combo_${Date.now()}`,
      name: name.trim().toUpperCase(),
      tagline:
        tagline.trim() ||
        "Curated athlete supplement & gear stack at exclusive bundle pricing.",
      artworkImage:
        images[0] || "/images/products/gold-standard-isolate.png",
      galleryImages: images,
      productIds,
      customItems,
      regularPrice: effectiveRegular,
      costPriceOverride:
        costOverride.trim() !== "" ? effectiveCost : undefined,
      bundlePrice: Math.max(0, Number(bundlePrice) || 0),
      showCountdown,
      endDate: showCountdown
        ? endDate.length === 16
          ? `${endDate}:00`
          : endDate
        : undefined,
      isActive,
    };

    onSave(payload, !editingCombo);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden bg-[#111115] border border-[#d4af37]/35 rounded-2xl shadow-2xl"
      >
        {/* Pinned Header */}
        <div className="shrink-0 px-6 py-4 border-b border-white/10 bg-[#131318] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Bundle Stack &amp; Manual Pricing Builder</span>
            </span>
            <h2 className="text-xl font-black uppercase tracking-wider text-white font-heading mt-0.5">
              {editingCombo ? "Edit Combo Pack" : "Create Combo Pack"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[#16161C] border border-white/10 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable 2-Column Body */}
        <div
          data-lenis-prevent
          className="flex-1 min-h-0 overflow-y-auto p-6 scrollbar-thin"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column (7 cols): Form Inputs */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Combo Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. LEAN MUSCLE STACK"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. Whey Isolate + Free Shaker Bottle"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>
              </div>

              {/* Supplement Selector */}
              <div className="p-3.5 rounded-xl bg-[#16161C] border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-white">
                    Supplements ({productIds.length} selected)
                  </label>
                  <span className="text-[10px] text-zinc-400">
                    Total items: {productIds.length + customItems.length} (min 2)
                  </span>
                </div>
                <div
                  data-lenis-prevent
                  className="max-h-32 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin"
                >
                  {products.map((p) => {
                    const checked = productIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleProduct(p.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${
                          checked
                            ? "bg-[#d4af37]/15 border-[#d4af37]/45 text-white"
                            : "bg-[#09090B] border-white/5 text-zinc-400 hover:text-white"
                        }`}
                      >
                        <span className="truncate pr-3 font-medium">
                          {p.brand} â€” {p.name}
                        </span>
                        <span className="font-mono text-[10px] shrink-0">
                          Cost {formatLKR(p.costPrice || 0, false)} Â· Sell{" "}
                          {formatLKR(p.price, false)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* + ADD CUSTOM ITEM / ACCESSORY */}
              <div className="p-3.5 rounded-xl bg-[#16161C] border border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#d4af37] flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5" />
                    <span>+ Add Custom Item / Accessory</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {CUSTOM_ITEM_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          setItemName(preset.name);
                          setItemCost(String(preset.costLkr));
                          setItemRetail(String(preset.retailValueLkr));
                        }}
                        className="px-2 py-0.5 rounded bg-[#09090B] border border-white/10 text-[10px] font-semibold text-zinc-300 hover:border-[#d4af37]/45 hover:text-[#d4af37] cursor-pointer"
                      >
                        + {preset.name.split(" ")[1] || preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-5">
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Item Name
                    </label>
                    <input
                      type="text"
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder="e.g. LironFit Shaker 700ml"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Cost (LKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={itemCost}
                      onChange={(e) => setItemCost(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg bg-[#09090B] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Retail (LKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={itemRetail}
                      onChange={(e) => setItemRetail(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg bg-[#09090B] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div className="sm:col-span-3 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setItemBadgeType((prev) =>
                          prev === "FREE GIFT" ? "INCLUDED ITEM" : "FREE GIFT"
                        )
                      }
                      className={`flex-1 px-2 py-1.5 rounded-lg text-[9px] font-bold uppercase border cursor-pointer ${
                        itemBadgeType === "FREE GIFT"
                          ? "bg-[#d4af37]/15 border-[#d4af37]/40 text-[#d4af37]"
                          : "bg-[#09090B] border-white/10 text-zinc-300"
                      }`}
                    >
                      {itemBadgeType}
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustomItem}
                      disabled={!itemName.trim()}
                      className="px-2.5 py-1.5 rounded-lg btn-lironfit-gold text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {customItems.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {customItems.map((ci) => (
                      <div
                        key={ci.id}
                        className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#09090B] border border-white/8 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                              ci.badgeType === "FREE GIFT"
                                ? "bg-[#d4af37]/20 text-[#d4af37]"
                                : "bg-white/10 text-zinc-300"
                            }`}
                          >
                            {ci.badgeType}
                          </span>
                          <span className="text-white truncate">{ci.name}</span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0 font-mono text-[10px] text-zinc-400">
                          <span>Cost {formatLKR(ci.costLkr, false)}</span>
                          <span>Val {formatLKR(ci.retailValueLkr, false)}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setCustomItems((prev) =>
                                prev.filter((x) => x.id !== ci.id)
                              )
                            }
                            className="text-zinc-500 hover:text-red-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 100% Manual Pricing Control */}
              <div
                className={`p-3.5 rounded-xl border space-y-2.5 ${
                  isProfitPos
                    ? "bg-emerald-950/20 border-emerald-500/35"
                    : "bg-red-950/25 border-red-500/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                    <Calculator className="w-4 h-4 text-[#d4af37]" />
                    <span>Manual Pricing &amp; Profit Control</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#d4af37]/20 border border-[#d4af37]/40 text-[10px] font-mono font-bold text-[#d4af37]">
                    Customer Saves {formatLKR(customerSavings, false)}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-[#09090B] border border-white/10">
                    <label className="text-[9px] text-zinc-400 uppercase block">
                      Total Cost / COGS
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder={String(autoCost)}
                      value={costOverride}
                      onChange={(e) => setCostOverride(e.target.value)}
                      className="w-full bg-transparent font-mono font-bold text-zinc-200 text-xs focus:outline-none mt-0.5"
                    />
                  </div>

                  <div className="p-2 rounded-lg bg-[#09090B] border border-white/15">
                    <label className="text-[9px] text-zinc-300 uppercase block">
                      Regular Value (LKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={effectiveRegular}
                      onChange={(e) =>
                        setManualRegular(Math.max(0, Number(e.target.value)))
                      }
                      className="w-full bg-transparent font-mono font-bold text-zinc-200 text-xs focus:outline-none mt-0.5"
                    />
                  </div>

                  <div className="p-2 rounded-lg bg-[#09090B] border border-[#d4af37]/50">
                    <label className="text-[9px] text-[#d4af37] uppercase block">
                      Final Combo Price
                    </label>
                    <input
                      type="number"
                      min={100}
                      value={bundlePrice}
                      onChange={(e) => setBundlePrice(Number(e.target.value))}
                      className="w-full bg-transparent font-mono font-black text-white text-xs focus:outline-none mt-0.5"
                    />
                  </div>

                  <div className="p-2 rounded-lg bg-[#09090B]/70 border border-white/5">
                    <span className="text-[9px] text-zinc-400 uppercase block">
                      Net Profit
                    </span>
                    <span
                      className={`font-mono font-black text-xs mt-0.5 block ${
                        isProfitPos ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {isProfitPos ? "+" : "-"}
                      {formatLKR(Math.abs(comboNetProfit), false)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Multi-Photo Gallery Uploader */}
              <MultiImageUploader
                label="Combo Artwork / Photos"
                images={images}
                onChange={(next) => {
                  setImages(next);
                  setPreviewIdx(0);
                }}
              />

              {/* Countdown & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Countdown Timer
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCountdown((v) => !v)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border cursor-pointer ${
                        showCountdown
                          ? "bg-[#d4af37]/15 border-[#d4af37]/40 text-[#d4af37]"
                          : "bg-zinc-800 border-white/10 text-zinc-400"
                      }`}
                    >
                      {showCountdown ? "ON" : "OFF"}
                    </button>
                  </div>
                  <input
                    type="datetime-local"
                    disabled={!showCountdown}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs font-mono text-white disabled:opacity-40 [color-scheme:dark]"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setIsActive((v) => !v)}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border cursor-pointer ${
                      isActive
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-zinc-800 border-white/10 text-zinc-400"
                    }`}
                  >
                    {isActive ? "Status: Active on Storefront" : "Status: Paused"}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols): Sticky Live Storefront Combo Preview */}
            <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-2.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37] block">
                Live Storefront Combo Stack Preview
              </span>

              <div className="bg-[#09090B] border border-[#d4af37]/35 rounded-2xl overflow-hidden shadow-xl">
                <div className="relative h-48 bg-gradient-to-br from-[#191610] via-[#131318] to-[#09090B] flex items-center justify-center p-4 border-b border-white/[0.08]">
                  {activePreviewSrc && !failedPreviewMap[activePreviewSrc] ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={activePreviewSrc}
                      alt="Combo preview"
                      onError={() =>
                        setFailedPreviewMap((prev) => ({
                          ...prev,
                          [activePreviewSrc]: true,
                        }))
                      }
                      className="w-36 h-36 object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-[#d4af37]/60">
                      <Package className="w-10 h-10" />
                      <span className="text-[10px] font-mono uppercase">
                        Combo Artwork
                      </span>
                    </div>
                  )}

                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#d4af37] text-[#09090B] text-[10px] font-black uppercase inline-flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    <span>COMBO STACK</span>
                  </span>

                  {customerSavings > 0 && (
                    <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-black">
                      SAVE {formatLKR(customerSavings, false)}
                    </span>
                  )}

                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewIdx(
                            (prev) => (prev - 1 + images.length) % images.length
                          )
                        }
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/60 text-white hover:text-[#d4af37] cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewIdx((prev) => (prev + 1) % images.length)
                        }
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/60 text-white hover:text-[#d4af37] cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <div className="absolute bottom-2.5 right-3 flex items-center gap-1">
                        {images.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setPreviewIdx(i)}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              i === safePreviewIdx
                                ? "w-4 bg-[#d4af37]"
                                : "w-1.5 bg-zinc-600"
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  <h3 className="text-lg font-black uppercase tracking-wide text-white font-heading leading-tight">
                    {name || "COMBO STACK HEADLINE"}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2">
                    {tagline ||
                      "Curated athlete supplement & gear stack at exclusive bundle pricing."}
                  </p>

                  <ul className="space-y-1">
                    {selectedProducts.map((item) => (
                      <li
                        key={item.id}
                        className="text-[11px] text-zinc-200 flex items-center gap-1.5"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] shrink-0" />
                        <span className="truncate">{item.name}</span>
                      </li>
                    ))}
                    {customItems.map((ci) => (
                      <li
                        key={ci.id}
                        className={`text-[11px] flex items-center gap-1.5 ${
                          ci.badgeType === "FREE GIFT"
                            ? "text-[#d4af37] font-bold"
                            : "text-zinc-200"
                        }`}
                      >
                        {ci.badgeType === "FREE GIFT" ? (
                          <Gift className="w-3 h-3 shrink-0 text-[#d4af37]" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                        )}
                        <span className="truncate">{ci.name}</span>
                        {ci.badgeType === "FREE GIFT" && (
                          <span className="px-1.5 py-0.5 rounded bg-[#d4af37]/20 text-[9px] font-black uppercase shrink-0">
                            FREE GIFT
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>

                  {showCountdown && (
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { label: "D", val: "03" },
                        { label: "H", val: "18" },
                        { label: "M", val: "42" },
                        { label: "S", val: "19" },
                      ].map((u) => (
                        <div
                          key={u.label}
                          className="py-1 rounded-lg bg-[#131318] border border-[#d4af37]/25 text-center font-mono text-[11px] font-black text-[#d4af37]"
                        >
                          {u.val}
                          <span className="text-[8px] text-zinc-500 ml-0.5">
                            {u.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
                    <div>
                      {effectiveRegular > bundlePrice && (
                        <span className="text-[10px] font-mono text-zinc-500 line-through block">
                          {formatLKR(effectiveRegular, false)}
                        </span>
                      )}
                      <span className="text-base font-black font-mono text-[#d4af37]">
                        {formatLKR(bundlePrice, false)}
                      </span>
                    </div>

                    <span className="px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center gap-1.5">
                      <ShoppingBag className="w-3 h-3" />
                      <span>ADD STACK</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 px-6 py-4 border-t border-white/10 bg-[#131318] flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-dark cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>{editingCombo ? "Save Combo Pack" : "Publish Combo"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
