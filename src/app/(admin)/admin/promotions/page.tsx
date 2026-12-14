"use client";

import React, { useState, useMemo } from "react";
import {
  Mail,
  Send,
  MousePointerClick,
  Users,
  Search,
  Plus,
  Eye,
  Copy,
  X,
  ShieldCheck,
  Package,
} from "lucide-react";
import PromotionComposerModal, {
  EmailCampaign,
  CampaignStatus,
  SubscribedCustomer,
} from "@/components/admin/PromotionComposerModal";

type CampaignFilterTab = "ALL CAMPAIGNS" | "SENT" | "DRAFT" | "SCHEDULED";

const SUBSCRIBED_CUSTOMERS: SubscribedCustomer[] = [
  { id: "sub_1", name: "Kasun Perera", email: "kasun.p@gmail.com", segment: "VIP" },
  { id: "sub_2", name: "Nadeesha Fernando", email: "nadeesha.f@gmail.com", segment: "VIP" },
  { id: "sub_3", name: "Dilshan Jayawardena", email: "dilshan.j@gmail.com", segment: "First-Time" },
  { id: "sub_4", name: "Tharindu Silva", email: "tharindu.s@gmail.com", segment: "VIP" },
  { id: "sub_5", name: "Malith Wickramasinghe", email: "malith.w@gmail.com", segment: "First-Time" },
];

const INITIAL_CAMPAIGNS: EmailCampaign[] = [
  {
    id: "cmp_1",
    subject: "FLASH DROP: 20% OFF Gold Standard Whey Isolate!",
    tagline: "LIRONFIT VAULT EXCLUSIVE Â· 48 HOURS ONLY",
    badgeText: "20% OFF",
    messageBody:
      "Fuel your lean muscle gains with 100% USA-imported Whey Isolate. Use FLASH20 at checkout before the countdown hits zero.",
    promoCode: "FLASH20",
    bannerImage: "/images/products/gold-standard-isolate.png",
    linkedOfferLabel: "FLASH20",
    audienceSegment: "All Customers",
    recipientCount: 142,
    sentDate: "Nov 28, 2026 â€¢ 08:30 PM",
    openRatePercent: 68,
    clicksCount: 34,
    status: "SENT",
  },
  {
    id: "cmp_2",
    subject: "VIP Early Access: Lean Muscle Stack + Free Shaker",
    tagline: "FOR OUR REPEAT ATHLETES",
    badgeText: "COMBO STACK",
    messageBody:
      "Save Rs. 8,000 on our Whey Isolate + Creatine bundle plus get a complimentary LironFit Shaker Bottle 700ml.",
    promoCode: "COACH10",
    bannerImage: "/images/products/creatine-monohydrate.png",
    linkedOfferLabel: "LEAN MUSCLE STACK",
    audienceSegment: "VIP / Repeat Buyers",
    recipientCount: 58,
    sentDate: "Nov 25, 2026 â€¢ 10:15 AM",
    openRatePercent: 74,
    clicksCount: 22,
    status: "SENT",
  },
  {
    id: "cmp_3",
    subject: "December Mass Gainer Blitz â€” Save Rs. 4,500",
    tagline: "UPCOMING VAULT LAUNCH",
    badgeText: "SAVE Rs. 4,500",
    messageBody:
      "Get ready for our December bulking drop on Critical Mass 6 kg formulas.",
    promoCode: "MASS4500",
    bannerImage: "/images/products/critical-mass.png",
    linkedOfferLabel: "MASS4500",
    audienceSegment: "All Customers",
    recipientCount: 142,
    sentDate: "Dec 05, 2026 â€¢ 09:00 AM",
    openRatePercent: 0,
    clicksCount: 0,
    status: "SCHEDULED",
  },
];

export default function AdminPromotionsPage() {
  const [campaigns, setCampaigns] =
    useState<EmailCampaign[]>(INITIAL_CAMPAIGNS);
  const [tab, setTab] = useState<CampaignFilterTab>("ALL CAMPAIGNS");
  const [search, setSearch] = useState("");
  const [composerState, setComposerState] = useState<{
    open: boolean;
    duplicateFrom: EmailCampaign | null;
  }>({ open: false, duplicateFrom: null });
  const [previewCampaign, setPreviewCampaign] = useState<EmailCampaign | null>(
    null
  );

  const counts = useMemo<Record<CampaignFilterTab, number>>(
    () => ({
      "ALL CAMPAIGNS": campaigns.length,
      SENT: campaigns.filter((c) => c.status === "SENT").length,
      DRAFT: campaigns.filter((c) => c.status === "DRAFT").length,
      SCHEDULED: campaigns.filter((c) => c.status === "SCHEDULED").length,
    }),
    [campaigns]
  );

  const sentCampaigns = campaigns.filter((c) => c.status === "SENT");
  const avgOpenRate =
    sentCampaigns.length > 0
      ? Math.round(
          sentCampaigns.reduce((s, c) => s + c.openRatePercent, 0) /
            sentCampaigns.length
        )
      : 0;
  const totalClicks = sentCampaigns.reduce((s, c) => s + c.clicksCount, 0);

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (tab !== "ALL CAMPAIGNS" && c.status !== tab) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.subject.toLowerCase().includes(q) ||
          c.linkedOfferLabel.toLowerCase().includes(q) ||
          c.audienceSegment.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, tab, search]);

  const statusBadge = (status: CampaignStatus) => {
    if (status === "SENT")
      return "bg-emerald-500/15 border-emerald-500/40 text-emerald-300";
    if (status === "SCHEDULED")
      return "bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]";
    return "bg-zinc-800 border-white/10 text-zinc-400";
  };

  return (
    <div className="-m-4 sm:-m-6 lg:-m-8 h-[calc(100vh-4rem)] flex flex-col overflow-hidden px-4 sm:px-6 py-4 gap-4 bg-[#09090B]">
      {/* Fixed Top Command Deck */}
      <div className="shrink-0 rounded-xl border border-white/[0.08] bg-[#0e0e12] overflow-hidden">
        {/* Compact 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
          <div className="px-5 py-3.5 border-t-2 border-t-[#d4af37]/80 lg:border-t-0 lg:border-l-2 lg:border-l-[#d4af37]/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                SUBSCRIBED CUSTOMER EMAILS
              </span>
              <Users className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-white font-heading mt-1">
              142
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                PROMO BLASTS SENT
              </span>
              <Send className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#38BDF8] font-heading mt-1">
              {counts.SENT}
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                AVG. EMAIL OPEN RATE
              </span>
              <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-400 font-heading mt-1">
              {avgOpenRate}%
            </div>
          </div>

          <div className="px-5 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                OFFER CLICKS / CONVERSIONS
              </span>
              <MousePointerClick className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#d4af37] font-heading mt-1">
              {totalClicks}
            </div>
          </div>
        </div>

        {/* Filter & Action Toolbar */}
        <div className="px-4 py-3 bg-[#131318] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              ["ALL CAMPAIGNS", "SENT", "DRAFT", "SCHEDULED"] as CampaignFilterTab[]
            ).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer ${
                  tab === t ? "btn-lironfit-gold" : "btn-lironfit-dark"
                }`}
              >
                <span>{t}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] leading-none ${
                    tab === t
                      ? "bg-[#09090B] text-white"
                      : "bg-[#09090B]/70 text-[#E2C275]"
                  }`}
                >
                  {counts[t]}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subject, code, audience..."
                className="w-full bg-[#09090B] border border-white/12 focus:border-[#d4af37] rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setComposerState({ open: true, duplicateFrom: null })
              }
              className="px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>CREATE EMAIL PROMOTION</span>
            </button>
          </div>
        </div>
      </div>

      {/* Framed Scrollable Campaign History Table */}
      <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-white/[0.08] bg-[#0e0e12] overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col overflow-x-auto">
          <div className="min-w-[1040px] flex-1 min-h-0 flex flex-col">
            <div className="shrink-0 bg-[#131318] border-b border-white/[0.08] grid grid-cols-[minmax(260px,2fr)_minmax(130px,1fr)_minmax(135px,1fr)_minmax(85px,0.7fr)_minmax(145px,1.1fr)_minmax(125px,1fr)_minmax(90px,0.75fr)_minmax(150px,1.1fr)] items-center px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <div>Campaign Subject &amp; Preview</div>
              <div>Linked Offer / Code</div>
              <div>Target Audience</div>
              <div>Recipients</div>
              <div>Sent Date</div>
              <div>Open / Click</div>
              <div>Status</div>
              <div className="text-right">Actions</div>
            </div>

            <div
              data-lenis-prevent
              className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.06] scrollbar-thin"
            >
              {filtered.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500 uppercase tracking-widest">
                  No email campaigns match your filter.
                </div>
              ) : (
                filtered.map((cmp) => (
                  <div
                    key={cmp.id}
                    className="grid grid-cols-[minmax(260px,2fr)_minmax(130px,1fr)_minmax(135px,1fr)_minmax(85px,0.7fr)_minmax(145px,1.1fr)_minmax(125px,1fr)_minmax(90px,0.75fr)_minmax(150px,1.1fr)] items-center px-5 py-3.5 text-xs hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="pr-3 min-w-0">
                      <div className="font-bold text-white truncate">
                        {cmp.subject}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {cmp.messageBody}
                      </div>
                    </div>

                    <div className="pr-3">
                      <span className="px-2 py-0.5 rounded bg-[#d4af37]/15 border border-[#d4af37]/35 font-mono text-[10px] font-bold text-[#d4af37]">
                        {cmp.linkedOfferLabel}
                      </span>
                    </div>

                    <div className="text-zinc-300 pr-3 truncate">
                      {cmp.audienceSegment}
                    </div>

                    <div className="font-mono font-bold text-white pr-3">
                      {cmp.recipientCount}
                    </div>

                    <div className="font-mono text-[11px] text-zinc-400 pr-3">
                      {cmp.sentDate}
                    </div>

                    <div className="font-mono text-[11px] pr-3">
                      {cmp.status === "SENT" ? (
                        <span className="text-emerald-300">
                          {cmp.openRatePercent}% open Â· {cmp.clicksCount} clicks
                        </span>
                      ) : (
                        <span className="text-zinc-500">â€”</span>
                      )}
                    </div>

                    <div className="pr-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${statusBadge(
                          cmp.status
                        )}`}
                      >
                        {cmp.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewCampaign(cmp)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#16161C] border border-white/10 text-[11px] font-bold text-zinc-200 hover:border-[#d4af37]/45 hover:text-[#d4af37] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setComposerState({ open: true, duplicateFrom: cmp })
                        }
                        aria-label="Duplicate and resend"
                        className="p-1.5 rounded-lg bg-[#16161C] border border-white/10 text-zinc-300 hover:text-[#d4af37] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create / Duplicate Email Promotion Modal */}
      {composerState.open && (
        <PromotionComposerModal
          subscribers={SUBSCRIBED_CUSTOMERS}
          initialCampaign={composerState.duplicateFrom}
          onClose={() =>
            setComposerState({ open: false, duplicateFrom: null })
          }
          onPublish={(newCampaign) =>
            setCampaigns((prev) => [newCampaign, ...prev])
          }
        />
      )}

      {/* Read-Only Email Preview Modal */}
      {previewCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md bg-[#09090B] border border-[#d4af37]/40 rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-[#131318] border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#d4af37]">
                Email Preview Â· {previewCampaign.status}
              </span>
              <button
                type="button"
                onClick={() => setPreviewCampaign(null)}
                className="p-1 rounded-lg bg-[#16161C] text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-center">
              <div className="font-heading text-2xl font-black text-white">
                LIRONFIT<span className="text-[#d4af37]">.LK</span>
              </div>
              <div className="relative h-32 rounded-xl bg-[#131318] border border-white/10 flex items-center justify-center">
                {previewCampaign.bannerImage ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={previewCampaign.bannerImage}
                    alt={previewCampaign.subject}
                    className="h-24 object-contain"
                  />
                ) : (
                  <Package className="w-8 h-8 text-[#d4af37]/60" />
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#d4af37] text-[#09090B] text-[10px] font-black">
                  {previewCampaign.badgeText}
                </span>
              </div>
              <h3 className="font-heading text-lg font-black uppercase text-white">
                {previewCampaign.subject}
              </h3>
              <p className="text-xs text-zinc-400">
                {previewCampaign.messageBody}
              </p>
              {previewCampaign.promoCode && (
                <div className="px-4 py-2 rounded-xl bg-[#131318] border border-dashed border-[#d4af37]/50 inline-block font-mono font-black text-[#d4af37]">
                  {previewCampaign.promoCode}
                </div>
              )}
              <div className="pt-2 border-t border-white/10 text-[10px] text-zinc-500 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Sent to {previewCampaign.recipientCount} recipients</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
