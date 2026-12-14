"use client";

import React, { useState, useRef } from "react";
import {
  X,
  Mail,
  Send,
  Upload,
  Sparkles,
  Users,
  ArrowRight,
  Package,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useToast } from "@/context/ToastContext";

export type CampaignStatus = "SENT" | "DRAFT" | "SCHEDULED";
export type AudienceSegment =
  | "All Customers"
  | "VIP / Repeat Buyers"
  | "First-Time Buyers"
  | "Select Specific Customers";

export interface EmailCampaign {
  id: string;
  subject: string;
  tagline: string;
  badgeText: string;
  messageBody: string;
  promoCode?: string;
  bannerImage: string;
  linkedOfferLabel: string;
  audienceSegment: AudienceSegment;
  recipientCount: number;
  sentDate: string;
  openRatePercent: number;
  clicksCount: number;
  status: CampaignStatus;
}

export interface SubscribedCustomer {
  id: string;
  name: string;
  email: string;
  segment: "VIP" | "First-Time";
}

interface PromotionComposerModalProps {
  subscribers: SubscribedCustomer[];
  initialCampaign?: EmailCampaign | null;
  onClose: () => void;
  onPublish: (campaign: EmailCampaign) => void;
}

export default function PromotionComposerModal({
  subscribers,
  initialCampaign,
  onClose,
  onPublish,
}: PromotionComposerModalProps) {
  const { offers, combos } = useAdmin();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedImport, setSelectedImport] = useState("custom");
  const [subject, setSubject] = useState(
    initialCampaign?.subject ||
      "FLASH DROP: 20% OFF Gold Standard Whey Isolate!"
  );
  const [tagline, setTagline] = useState(
    initialCampaign?.tagline || "LIRONFIT VAULT EXCLUSIVE Â· 48 HOURS ONLY"
  );
  const [badgeText, setBadgeText] = useState(
    initialCampaign?.badgeText || "20% OFF"
  );
  const [messageBody, setMessageBody] = useState(
    initialCampaign?.messageBody ||
      "Fuel your lean muscle gains with 100% USA-imported Whey Isolate. Use the VIP code below at checkout before the vault timer hits zero."
  );
  const [promoCode, setPromoCode] = useState(
    initialCampaign?.promoCode || "FLASH20"
  );
  const [bannerImage, setBannerImage] = useState(
    initialCampaign?.bannerImage || "/images/products/gold-standard-isolate.png"
  );
  const [bannerFailed, setBannerFailed] = useState(false);

  const [audienceSegment, setAudienceSegment] = useState<AudienceSegment>(
    initialCampaign?.audienceSegment || "All Customers"
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(
    subscribers.slice(0, 3).map((s) => s.id)
  );
  const [isSending, setIsSending] = useState(false);

  // Calculate target recipient count
  const targetCount =
    audienceSegment === "All Customers"
      ? 142
      : audienceSegment === "VIP / Repeat Buyers"
      ? 58
      : audienceSegment === "First-Time Buyers"
      ? 84
      : selectedIds.length;

  const handleImportChange = (val: string) => {
    setSelectedImport(val);
    if (val === "custom") return;

    if (val.startsWith("offer:")) {
      const id = val.replace("offer:", "");
      const found = offers.find((o) => o.id === id);
      if (found) {
        setSubject(`${found.badgeText} â€” ${found.headline}`);
        setTagline("LIRONFIT.LK TIMED FLASH DEAL");
        setBadgeText(found.badgeText);
        setMessageBody(found.subtitle);
        setPromoCode(found.promoCode || "");
        setBannerImage(found.bannerImage);
        setBannerFailed(false);
      }
    } else if (val.startsWith("combo:")) {
      const id = val.replace("combo:", "");
      const found = combos.find((c) => c.id === id);
      if (found) {
        setSubject(`COMBO STACK DEAL: ${found.name} at Rs. ${found.bundlePrice.toLocaleString()}`);
        setTagline("EXCLUSIVE BUNDLE STACK");
        setBadgeText("COMBO STACK");
        setMessageBody(found.tagline);
        setPromoCode("");
        setBannerImage(found.artworkImage);
        setBannerFailed(false);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      showToast({
        type: "error",
        title: "Unsupported Format",
        subtitle: "Use PNG, JPEG, or WebP.",
      });
      return;
    }
    setBannerImage(URL.createObjectURL(file));
    setBannerFailed(false);
  };

  const handleSendBlast = async (status: CampaignStatus) => {
    if (!subject.trim()) {
      showToast({
        type: "error",
        title: "Subject Required",
        subtitle: "Enter an email subject line.",
      });
      return;
    }
    if (status === "SENT" && targetCount === 0) {
      showToast({
        type: "error",
        title: "No Recipients Selected",
        subtitle: "Select at least 1 customer email.",
      });
      return;
    }

    if (status === "SENT") {
      setIsSending(true);
      await new Promise((r) => setTimeout(r, 650));
      setIsSending(false);
    }

    const campaign: EmailCampaign = {
      id: `cmp_${Date.now()}`,
      subject: subject.trim(),
      tagline: tagline.trim(),
      badgeText: badgeText.trim() || "PROMO",
      messageBody: messageBody.trim(),
      promoCode: promoCode.trim().toUpperCase() || undefined,
      bannerImage,
      linkedOfferLabel: promoCode.trim()
        ? promoCode.trim().toUpperCase()
        : badgeText.trim() || "Custom Blast",
      audienceSegment,
      recipientCount: targetCount,
      sentDate:
        status === "SENT"
          ? "Nov 29, 2026 â€¢ Just Now"
          : status === "DRAFT"
          ? "Draft"
          : "Scheduled",
      openRatePercent: status === "SENT" ? 64 : 0,
      clicksCount: status === "SENT" ? Math.max(1, Math.round(targetCount * 0.18)) : 0,
      status,
    };

    onPublish(campaign);
    showToast({
      type: "gold",
      title:
        status === "SENT"
          ? "Promotion Blast Sent!"
          : "Campaign Saved as Draft",
      subtitle:
        status === "SENT"
          ? `Delivered to ${targetCount} subscribed athlete emails.`
          : "Saved to Promotions history.",
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden bg-[#111115] border border-[#d4af37]/35 rounded-2xl shadow-2xl">
        {/* Pinned Header */}
        <div className="shrink-0 px-6 py-4 border-b border-white/10 bg-[#131318] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>Athlete Email Blast Composer</span>
            </span>
            <h2 className="text-xl font-black uppercase tracking-wider text-white font-heading mt-0.5">
              Create Email Promotion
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
            {/* Left Column (7 cols): Campaign Settings */}
            <div className="lg:col-span-7 space-y-4">
              {/* 1-Click Import Active Offer / Combo */}
              <div className="p-3.5 rounded-xl bg-[#16161C] border border-[#d4af37]/30 space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-[#d4af37] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>1-Click Import Active Offer / Combo</span>
                </label>
                <select
                  value={selectedImport}
                  onChange={(e) => handleImportChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                >
                  <option value="custom">Custom Promotion (Manual)</option>
                  {offers.map((o) => (
                    <option key={o.id} value={`offer:${o.id}`}>
                      Offer: {o.headline} ({o.badgeText})
                    </option>
                  ))}
                  {combos.map((c) => (
                    <option key={c.id} value={`combo:${c.id}`}>
                      Combo: {c.name} (Rs. {c.bundlePrice.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Target Customer Segment */}
              <div className="p-3.5 rounded-xl bg-[#16161C] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>Target Customer Segment</span>
                  </label>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-[10px] font-mono font-bold text-[#d4af37]">
                    Target: {targetCount} Customer Emails
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      "All Customers",
                      "VIP / Repeat Buyers",
                      "First-Time Buyers",
                      "Select Specific Customers",
                    ] as AudienceSegment[]
                  ).map((seg) => (
                    <button
                      key={seg}
                      type="button"
                      onClick={() => setAudienceSegment(seg)}
                      className={`px-3 py-2 rounded-lg text-[11px] font-bold uppercase text-left border cursor-pointer ${
                        audienceSegment === seg
                          ? "bg-[#d4af37]/15 border-[#d4af37]/50 text-[#d4af37]"
                          : "bg-[#09090B] border-white/10 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {seg}
                    </button>
                  ))}
                </div>

                {audienceSegment === "Select Specific Customers" && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {subscribers.map((sub) => {
                      const picked = selectedIds.includes(sub.id);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            setSelectedIds((prev) =>
                              prev.includes(sub.id)
                                ? prev.filter((x) => x !== sub.id)
                                : [...prev, sub.id]
                            )
                          }
                          className={`px-2.5 py-1 rounded-full text-[10px] font-mono border cursor-pointer ${
                            picked
                              ? "bg-[#38BDF8]/15 border-[#38BDF8]/45 text-[#38BDF8]"
                              : "bg-[#09090B] border-white/10 text-zinc-400"
                          }`}
                        >
                          {sub.name} ({sub.email})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Email Content Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Email Subject Line *
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Header Tagline
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Offer Badge
                    </label>
                    <input
                      type="text"
                      value={badgeText}
                      onChange={(e) => setBadgeText(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Promo Code
                    </label>
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs font-mono uppercase text-white focus:outline-none focus:border-[#d4af37]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Custom Message Body
                  </label>
                  <textarea
                    rows={3}
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37] resize-none"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300 block">
                    Email Banner Artwork
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-[#16161C] border border-dashed border-[#d4af37]/45 text-xs font-bold text-[#d4af37] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                    <input
                      type="text"
                      value={bannerImage.startsWith("blob:") ? "" : bannerImage}
                      onChange={(e) => {
                        setBannerImage(e.target.value);
                        setBannerFailed(false);
                      }}
                      placeholder="/images/products/..."
                      className="flex-1 px-3 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs font-mono text-zinc-300 focus:outline-none focus:border-[#d4af37]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols): Live Inbox Preview Card */}
            <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37] block">
                Live HTML Email Template Preview
              </span>

              <div className="rounded-2xl bg-[#09090B] border border-white/15 overflow-hidden shadow-2xl">
                {/* Mock Email Client Subject Bar */}
                <div className="px-4 py-2.5 bg-[#16161C] border-b border-white/10 text-[11px] space-y-0.5">
                  <div className="text-zinc-400">
                    From:{" "}
                    <span className="text-zinc-200 font-semibold">
                      LironFit.lk Vault &lt;offers@lironfit.lk&gt;
                    </span>
                  </div>
                  <div className="text-zinc-400 truncate">
                    Subject:{" "}
                    <span className="text-white font-bold">{subject}</span>
                  </div>
                </div>

                {/* Email Body */}
                <div className="p-5 space-y-4 text-center">
                  {/* Brand Header */}
                  <div>
                    <div className="font-heading text-2xl font-black tracking-wider text-white">
                      LIRONFIT<span className="text-[#d4af37]">.LK</span>
                    </div>
                    <p className="text-[9px] font-mono uppercase tracking-widest text-[#d4af37] mt-0.5">
                      {tagline || "LIRONFIT VAULT EXCLUSIVE"}
                    </p>
                  </div>

                  {/* Banner */}
                  <div className="relative h-36 rounded-xl bg-gradient-to-br from-[#191610] via-[#131318] to-[#09090B] border border-[#d4af37]/25 flex items-center justify-center p-3">
                    {bannerImage && !bannerFailed ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={bannerImage}
                        alt="Email banner"
                        onError={() => setBannerFailed(true)}
                        className="h-28 object-contain"
                      />
                    ) : (
                      <Package className="w-10 h-10 text-[#d4af37]/60" />
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded bg-[#d4af37] text-[#09090B] text-[10px] font-black uppercase">
                      {badgeText || "PROMO"}
                    </span>
                  </div>

                  {/* Copy */}
                  <div className="space-y-2">
                    <h3 className="font-heading text-lg font-black uppercase text-white leading-tight">
                      {subject}
                    </h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {messageBody}
                    </p>
                  </div>

                  {/* Promo Code Box */}
                  {promoCode.trim() && (
                    <div className="py-2.5 px-4 rounded-xl bg-[#131318] border border-dashed border-[#d4af37]/50 inline-block">
                      <span className="text-[9px] font-mono uppercase text-zinc-400 block">
                        USE CODE AT CHECKOUT
                      </span>
                      <span className="font-mono text-base font-black text-[#d4af37] tracking-widest">
                        {promoCode.toUpperCase()}
                      </span>
                    </div>
                  )}

                  {/* CTA */}
                  <div>
                    <span className="w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center justify-center gap-2">
                      <span>CLAIM OFFER ON LIRONFIT.LK</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  {/* Footer */}
                  <div className="pt-3 border-t border-white/10 text-[9px] text-zinc-500 space-y-1">
                    <div className="inline-flex items-center gap-1 text-zinc-400">
                      <ShieldCheck className="w-3 h-3 text-[#d4af37]" />
                      <span>100% Authentic USA/UK Direct Imports</span>
                    </div>
                    <p>
                      Colombo 03 Flagship Vault Â·{" "}
                      <span className="underline">Unsubscribe</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 px-6 py-4 border-t border-white/10 bg-[#131318] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleSendBlast("DRAFT")}
            className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-dark cursor-pointer"
          >
            Save Draft
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-dark cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSending}
              onClick={() => handleSendBlast("SENT")}
              className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>SENDING TO {targetCount} EMAILS...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>SEND PROMOTION BLAST</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
