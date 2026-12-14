"use client";

import React, { useState } from "react";
import {
  X,
  Check,
  Flame,
  Clock,
  Copy,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Package,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useToast } from "@/context/ToastContext";
import {
  TimedOffer,
  OfferDiscountType,
  OfferTargetScope,
} from "@/data/offersSchema";
import MultiImageUploader from "@/components/admin/MultiImageUploader";

interface OfferFormModalProps {
  editingOffer: TimedOffer | null;
  onClose: () => void;
  onSave: (offer: TimedOffer, isNew: boolean) => void;
}

const toLocalDatetimeValue = (isoOrLocal: string) => {
  if (!isoOrLocal) return "";
  return isoOrLocal.slice(0, 16);
};

export default function OfferFormModal({
  editingOffer,
  onClose,
  onSave,
}: OfferFormModalProps) {
  const { categories, products } = useAdmin();
  const { showToast } = useToast();

  const [headline, setHeadline] = useState(editingOffer?.headline || "");
  const [subtitle, setSubtitle] = useState(editingOffer?.subtitle || "");
  const [badgeText, setBadgeText] = useState(
    editingOffer?.badgeText || "20% OFF"
  );
  const [discountType, setDiscountType] = useState<OfferDiscountType>(
    editingOffer?.discountType || "percentage"
  );
  const [discountValue, setDiscountValue] = useState(
    String(editingOffer?.discountValue ?? 20)
  );
  const [promoCode, setPromoCode] = useState(editingOffer?.promoCode || "");
  const [targetScope, setTargetScope] = useState<OfferTargetScope>(
    editingOffer?.targetScope || "entire_store"
  );
  const [targetCategory, setTargetCategory] = useState(
    editingOffer?.targetCategory || categories[0]?.name || "Whey Protein"
  );
  const [targetProductId, setTargetProductId] = useState(
    editingOffer?.targetProductId || products[0]?.id || ""
  );
  const [images, setImages] = useState<string[]>(() => {
    if (editingOffer?.galleryImages && editingOffer.galleryImages.length > 0) {
      return editingOffer.galleryImages;
    }
    if (editingOffer?.bannerImage) return [editingOffer.bannerImage];
    return ["/images/products/gold-standard-isolate.png"];
  });
  const [previewIdx, setPreviewIdx] = useState(0);
  const [failedPreviewMap, setFailedPreviewMap] = useState<
    Record<string, boolean>
  >({});

  const [startDate, setStartDate] = useState(() =>
    editingOffer
      ? toLocalDatetimeValue(editingOffer.startDate)
      : "2026-11-29T00:00"
  );
  const [endDate, setEndDate] = useState(() =>
    editingOffer
      ? toLocalDatetimeValue(editingOffer.endDate)
      : "2026-12-02T23:59"
  );
  const [showCountdown, setShowCountdown] = useState(
    editingOffer?.showCountdown ?? true
  );
  const [isActive, setIsActive] = useState(editingOffer?.isActive ?? true);

  const safePreviewIdx = images.length > 0 ? previewIdx % images.length : 0;
  const activePreviewSrc = images[safePreviewIdx] || "";

  const applyDurationPreset = (hours: number) => {
    const base = startDate ? new Date(startDate) : new Date();
    const target = new Date(base.getTime() + hours * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    setEndDate(
      `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(
        target.getDate()
      )}T${pad(target.getHours())}:${pad(target.getMinutes())}`
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim()) {
      showToast({
        type: "error",
        title: "Offer Headline Required",
        subtitle: "Enter a headline for this flash deal.",
      });
      return;
    }

    const matchedProduct = products.find((p) => p.id === targetProductId);

    const payload: TimedOffer = {
      id: editingOffer?.id || `offer_${Date.now()}`,
      headline: headline.trim().toUpperCase(),
      subtitle:
        subtitle.trim() ||
        "Limited-time authentic supplement deal for Sri Lankan athletes.",
      badgeText: badgeText.trim().toUpperCase() || "FLASH DEAL",
      discountType,
      discountValue: Math.max(0, Number(discountValue) || 0),
      promoCode: promoCode.trim().toUpperCase() || undefined,
      targetScope,
      targetCategory: targetScope === "category" ? targetCategory : undefined,
      targetProductId: targetScope === "product" ? targetProductId : undefined,
      targetProductName:
        targetScope === "product" ? matchedProduct?.name : undefined,
      bannerImage:
        images[0] || "/images/products/gold-standard-isolate.png",
      galleryImages: images,
      startDate: startDate.length === 16 ? `${startDate}:00` : startDate,
      endDate: endDate.length === 16 ? `${endDate}:00` : endDate,
      showCountdown,
      isActive,
    };

    onSave(payload, !editingOffer);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden bg-[#111115] border border-[#d4af37]/35 rounded-2xl shadow-2xl"
      >
        {/* Pinned Modal Header */}
        <div className="shrink-0 px-6 py-4 border-b border-white/10 bg-[#131318] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37] flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              <span>Storefront Flash Deal Builder</span>
            </span>
            <h2 className="text-xl font-black uppercase tracking-wider text-white font-heading mt-0.5">
              {editingOffer ? "Edit Timed Offer" : "Create Timed Offer"}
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
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Offer Headline *
                  </label>
                  <input
                    type="text"
                    required
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. GOLD STANDARD ISOLATE FLASH DROP"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Subtitle / Tagline
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="e.g. Limited-time vault release on 100% Whey Isolate tubs."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Offer Badge Text *
                  </label>
                  <input
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="e.g. 20% OFF"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Optional Promo Code
                  </label>
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="e.g. FLASH20"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm font-mono uppercase text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Discount Type
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value as OfferDiscountType)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed_lkr">Fixed Amount (LKR)</option>
                    <option value="bundle">Bundle / Free Gift</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Discount Value
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={discountType === "bundle"}
                    value={discountType === "bundle" ? 0 : discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm font-mono text-white disabled:opacity-40 focus:outline-none focus:border-[#d4af37]"
                  />
                </div>
              </div>

              {/* Target Scope */}
              <div className="p-3.5 rounded-xl bg-[#16161C] border border-white/10 space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-white block">
                  Target Scope
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={targetScope}
                    onChange={(e) =>
                      setTargetScope(e.target.value as OfferTargetScope)
                    }
                    className="px-3 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                  >
                    <option value="entire_store">Entire Store</option>
                    <option value="category">Specific Category</option>
                    <option value="product">Selected Supplement</option>
                  </select>

                  {targetScope === "category" && (
                    <select
                      value={targetCategory}
                      onChange={(e) => setTargetCategory(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}

                  {targetScope === "product" && (
                    <select
                      value={targetProductId}
                      onChange={(e) => setTargetProductId(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#09090B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Multi-Photo Gallery Uploader */}
              <MultiImageUploader
                label="Offer Artwork / Photos"
                images={images}
                onChange={(next) => {
                  setImages(next);
                  setPreviewIdx(0);
                }}
              />

              {/* Time Schedule & Countdown */}
              <div className="p-3.5 rounded-xl bg-[#16161C] border border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Schedule &amp; Presets</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[
                      { label: "+24H", hrs: 24 },
                      { label: "+3D", hrs: 72 },
                      { label: "+7D", hrs: 168 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyDurationPreset(preset.hrs)}
                        className="px-2 py-1 rounded-md bg-[#09090B] border border-white/10 text-[10px] font-mono font-bold text-[#d4af37] hover:border-[#d4af37]/50 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Start Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-white/10 text-xs font-mono text-white [color-scheme:dark]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      End Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-white/10 text-xs font-mono text-white [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowCountdown((v) => !v)}
                    className={`px-3 py-2 rounded-lg text-[11px] font-bold uppercase border cursor-pointer ${
                      showCountdown
                        ? "bg-[#d4af37]/15 border-[#d4af37]/40 text-[#d4af37]"
                        : "bg-[#09090B] border-white/10 text-zinc-400"
                    }`}
                  >
                    Countdown: {showCountdown ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsActive((v) => !v)}
                    className={`px-3 py-2 rounded-lg text-[11px] font-bold uppercase border cursor-pointer ${
                      isActive
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-[#09090B] border-white/10 text-zinc-400"
                    }`}
                  >
                    Status: {isActive ? "ACTIVE" : "PAUSED"}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols): Sticky Live Storefront Preview Card */}
            <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-2.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37] block">
                Live Storefront Offer Card Preview
              </span>

              <div className="bg-[#09090B] border border-[#d4af37]/35 rounded-2xl overflow-hidden shadow-xl">
                {/* Artwork Area */}
                <div className="relative h-48 bg-gradient-to-br from-[#191610] via-[#131318] to-[#09090B] flex items-center justify-center p-4 border-b border-white/[0.08]">
                  {activePreviewSrc && !failedPreviewMap[activePreviewSrc] ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={activePreviewSrc}
                      alt="Offer preview"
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
                        LironFit Artwork
                      </span>
                    </div>
                  )}

                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#d4af37] text-[#09090B] text-[10px] font-black uppercase">
                    {badgeText || "20% OFF"}
                  </span>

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
                      <div className="absolute bottom-2.5 flex items-center gap-1">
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

                {/* Details */}
                <div className="p-4 space-y-3">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-[#d4af37]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    LIVE OFFER
                    {targetScope === "category" ? ` Â· ${targetCategory.toUpperCase()}` : ""}
                  </span>

                  <h3 className="text-lg font-black uppercase tracking-wide text-white font-heading leading-tight">
                    {headline || "FLASH DEAL HEADLINE"}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2">
                    {subtitle ||
                      "Limited-time authentic supplement deal for Sri Lankan athletes."}
                  </p>

                  {showCountdown && (
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { label: "DAYS", val: "03" },
                        { label: "HRS", val: "18" },
                        { label: "MIN", val: "42" },
                        { label: "SEC", val: "19" },
                      ].map((u) => (
                        <div
                          key={u.label}
                          className="py-1.5 rounded-lg bg-[#131318] border border-[#d4af37]/25 text-center"
                        >
                          <span className="block font-mono text-xs font-black text-[#d4af37]">
                            {u.val}
                          </span>
                          <span className="block text-[8px] font-mono text-zinc-500">
                            {u.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    {promoCode && (
                      <span className="px-2.5 py-2 rounded-xl bg-[#131318] border border-dashed border-[#d4af37]/50 text-[11px] font-mono font-bold text-[#d4af37] inline-flex items-center gap-1">
                        <span>{promoCode}</span>
                        <Copy className="w-3 h-3" />
                      </span>
                    )}
                    <span className="flex-1 py-2 px-3 rounded-xl text-[11px] font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center justify-center gap-1.5">
                      <span>CLAIM OFFER</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Modal Footer */}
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
            <span>{editingOffer ? "Save Offer" : "Publish Offer"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
