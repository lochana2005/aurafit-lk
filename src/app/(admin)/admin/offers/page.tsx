"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Flame,
  Layers,
  Clock,
  Percent,
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import {
  TimedOffer,
  ComboPack,
  getOfferStatus,
  getCountdownParts,
} from "@/data/offersSchema";
import OfferFormModal from "@/components/admin/OfferFormModal";
import ComboFormModal from "@/components/admin/ComboFormModal";
import StudioImage from "@/components/StudioImage";
import { formatLKR } from "@/lib/pricing";

type OfferFilterTab = "ALL" | "COMBO PACKS" | "TIMED OFFERS" | "LIVE" | "PAUSED";
const SSR_ANCHOR_MS = Date.parse("2026-11-29T00:00:00");

export default function AdminOffersPage() {
  const {
    offers,
    combos,
    products,
    isStorefrontOffersVisible,
    toggleStorefrontOffersVisible,
    saveOffer,
    toggleOfferStatus,
    deleteOffer,
    saveCombo,
    toggleComboStatus,
    deleteCombo,
  } = useAdmin();

  const [tab, setTab] = useState<OfferFilterTab>("ALL");
  const [search, setSearch] = useState("");
  const [nowMs, setNowMs] = useState<number>(SSR_ANCHOR_MS);
  const [offerModal, setOfferModal] = useState<{
    open: boolean;
    editing: TimedOffer | null;
  }>({ open: false, editing: null });
  const [comboModal, setComboModal] = useState<{
    open: boolean;
    editing: ComboPack | null;
  }>({ open: false, editing: null });

  useEffect(() => {
    const syncTimer = setTimeout(() => setNowMs(Date.now()), 0);
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      clearTimeout(syncTimer);
      clearInterval(interval);
    };
  }, []);

  const unifiedRows = useMemo(() => {
    const comboEntries = combos.map((combo) => {
      const selected = products.filter((p) => combo.productIds.includes(p.id));
      const autoRetail =
        selected.reduce((s, p) => s + p.price, 0) +
        (combo.customItems || []).reduce((s, i) => s + (i.retailValueLkr || 0), 0);
      const autoCost =
        selected.reduce((s, p) => s + (p.costPrice || 0), 0) +
        (combo.customItems || []).reduce((s, i) => s + (i.costLkr || 0), 0);
      const retail = combo.regularPrice ?? autoRetail;
      const cost = combo.costPriceOverride ?? autoCost;
      return {
        kind: "combo" as const,
        id: combo.id,
        title: combo.name,
        badge: `SAVE ${formatLKR(Math.max(0, retail - combo.bundlePrice), false)}`,
        image: combo.artworkImage,
        status: combo.isActive ? ("LIVE" as const) : ("PAUSED" as const),
        isActive: combo.isActive,
        combo,
        retail,
        cost,
        profit: combo.bundlePrice - cost,
      };
    });

    const offerEntries = offers.map((offer) => ({
      kind: "offer" as const,
      id: offer.id,
      title: offer.headline,
      badge: offer.badgeText,
      image: offer.bannerImage,
      status: getOfferStatus(offer, nowMs),
      isActive: offer.isActive,
      offer,
    }));

    return [...comboEntries, ...offerEntries];
  }, [combos, offers, products, nowMs]);

  const counts = useMemo<Record<OfferFilterTab, number>>(
    () => ({
      ALL: unifiedRows.length,
      "COMBO PACKS": unifiedRows.filter((r) => r.kind === "combo").length,
      "TIMED OFFERS": unifiedRows.filter((r) => r.kind === "offer").length,
      LIVE: unifiedRows.filter((r) => r.status === "LIVE").length,
      PAUSED: unifiedRows.filter((r) => r.status === "PAUSED").length,
    }),
    [unifiedRows]
  );

  const avgDiscount = useMemo(() => {
    const pctOffers = offers.filter(
      (o) => o.discountType === "percentage" && o.discountValue > 0
    );
    if (pctOffers.length === 0) return 0;
    return Math.round(
      pctOffers.reduce((s, o) => s + o.discountValue, 0) / pctOffers.length
    );
  }, [offers]);

  const filtered = useMemo(() => {
    return unifiedRows.filter((row) => {
      if (tab === "COMBO PACKS" && row.kind !== "combo") return false;
      if (tab === "TIMED OFFERS" && row.kind !== "offer") return false;
      if (tab === "LIVE" && row.status !== "LIVE") return false;
      if (tab === "PAUSED" && row.status !== "PAUSED") return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          row.title.toLowerCase().includes(q) ||
          row.badge.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [unifiedRows, tab, search]);

  return (
    <div className="-m-4 sm:-m-6 lg:-m-8 h-[calc(100vh-4rem)] flex flex-col overflow-hidden px-4 sm:px-6 py-4 gap-4 bg-[#09090B]">
      {/* Fixed Top Command Deck */}
      <div className="shrink-0 rounded-xl border border-white/[0.08] bg-[#0e0e12] overflow-hidden">
        {/* Master Storefront Visibility Switch Header */}
        <div className="px-5 py-3 bg-[#131318] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Flame className="w-4 h-4 text-[#d4af37]" />
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              STOREFRONT OFFERS &amp; COMBOS:
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                isStorefrontOffersVisible
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                  : "bg-red-500/15 border-red-500/40 text-red-300"
              }`}
            >
              {isStorefrontOffersVisible ? "LIVE" : "HIDDEN"}
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isStorefrontOffersVisible}
            onClick={toggleStorefrontOffersVisible}
            className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[#09090B] border border-white/12 text-xs font-bold text-zinc-200 hover:border-[#d4af37]/45 cursor-pointer"
          >
            <span>
              {isStorefrontOffersVisible
                ? "Hide from Homepage"
                : "Show on Homepage"}
            </span>
            <span
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                isStorefrontOffersVisible ? "bg-emerald-500" : "bg-zinc-700"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#09090B] transition-transform ${
                  isStorefrontOffersVisible ? "translate-x-4.5" : "translate-x-1"
                }`}
              />
            </span>
          </button>
        </div>

        {/* Compact 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
          <div className="px-5 py-3 border-t-2 border-t-[#d4af37]/80 lg:border-t-0 lg:border-l-2 lg:border-l-[#d4af37]/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                LIVE OFFERS &amp; COMBOS
              </span>
              <Flame className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
            </div>
            <div className="text-xl font-black text-emerald-400 font-heading mt-0.5">
              {counts.LIVE}
            </div>
          </div>

          <div className="px-5 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                COMBO STACKS
              </span>
              <Layers className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            </div>
            <div className="text-xl font-black text-[#38BDF8] font-heading mt-0.5">
              {counts["COMBO PACKS"]}
            </div>
          </div>

          <div className="px-5 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                TIMED FLASH OFFERS
              </span>
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            </div>
            <div className="text-xl font-black text-white font-heading mt-0.5">
              {counts["TIMED OFFERS"]}
            </div>
          </div>

          <div className="px-5 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                AVG. DEAL DISCOUNT
              </span>
              <Percent className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
            </div>
            <div className="text-xl font-black text-[#d4af37] font-heading mt-0.5">
              {avgDiscount}%
            </div>
          </div>
        </div>

        {/* Filter & Action Toolbar */}
        <div className="px-4 py-3 bg-[#131318] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              ["ALL", "COMBO PACKS", "TIMED OFFERS", "LIVE", "PAUSED"] as OfferFilterTab[]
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

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search deals..."
                className="w-full bg-[#09090B] border border-white/12 focus:border-[#d4af37] rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setComboModal({ open: true, editing: null })}
              className="px-3.5 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider btn-lironfit-dark border border-[#d4af37]/40 text-[#d4af37] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>CREATE COMBO PACK</span>
            </button>

            <button
              type="button"
              onClick={() => setOfferModal({ open: true, editing: null })}
              className="px-3.5 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>CREATE OFFER</span>
            </button>
          </div>
        </div>
      </div>

      {/* Framed Scrollable Offers & Combos List */}
      <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-white/[0.08] bg-[#0e0e12] overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col overflow-x-auto">
          <div className="min-w-[960px] flex-1 min-h-0 flex flex-col">
            <div className="shrink-0 bg-[#131318] border-b border-white/[0.08] grid grid-cols-[minmax(260px,2fr)_minmax(115px,0.9fr)_minmax(140px,1.1fr)_minmax(160px,1.2fr)_minmax(95px,0.8fr)_minmax(145px,1fr)] items-center px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <div>Deal / Combo Stack</div>
              <div>Type</div>
              <div>Discount / Pricing</div>
              <div>Countdown / Profit</div>
              <div>Status</div>
              <div className="text-right">Actions</div>
            </div>

            <div
              data-lenis-prevent
              className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.06] scrollbar-thin"
            >
              {filtered.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500 uppercase tracking-widest">
                  No offers or combo packs match your filter.
                </div>
              ) : (
                filtered.map((row) => {
                  const isCombo = row.kind === "combo";
                  const countdown = isCombo
                    ? row.combo.endDate
                      ? getCountdownParts(row.combo.endDate, nowMs)
                      : null
                    : getCountdownParts(row.offer.endDate, nowMs);

                  return (
                    <div
                      key={row.id}
                      className="grid grid-cols-[minmax(260px,2fr)_minmax(115px,0.9fr)_minmax(140px,1.1fr)_minmax(160px,1.2fr)_minmax(95px,0.8fr)_minmax(145px,1fr)] items-center px-5 py-3.5 text-xs hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="flex items-center gap-3 pr-3 min-w-0">
                        <div className="relative w-11 h-11 rounded-lg bg-[#09090B] border border-white/10 p-1 shrink-0 overflow-hidden">
                          <StudioImage
                            src={row.image}
                            alt={row.title}
                            fill
                            sizes="44px"
                            objectFit="contain"
                            fallbackLabel={row.title}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white font-heading uppercase truncate">
                            {row.title}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                            {isCombo
                              ? `${row.combo.productIds.length} supplements${
                                  row.combo.freeGiftTag
                                    ? ` + ${row.combo.freeGiftTag}`
                                    : ""
                                }`
                              : row.offer.promoCode || row.offer.targetScope}
                          </div>
                        </div>
                      </div>

                      <div className="pr-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            isCombo
                              ? "bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]"
                              : "bg-[#d4af37]/15 border-[#d4af37]/35 text-[#d4af37]"
                          }`}
                        >
                          {isCombo ? "COMBO PACK" : "TIMED OFFER"}
                        </span>
                      </div>

                      <div className="pr-3">
                        <span className="px-2 py-0.5 rounded bg-[#d4af37]/15 border border-[#d4af37]/35 font-bold text-[#d4af37] text-[11px]">
                          {row.badge}
                        </span>
                        {isCombo && (
                          <div className="text-[11px] font-mono text-zinc-300 mt-1">
                            Bundle: {formatLKR(row.combo.bundlePrice, false)}
                          </div>
                        )}
                      </div>

                      <div className="font-mono text-[11px] pr-3">
                        {isCombo ? (
                          <span className="text-emerald-400 font-bold">
                            Net Profit: +{formatLKR(row.profit, false)}
                          </span>
                        ) : countdown && row.status !== "EXPIRED" ? (
                          <span className="text-[#d4af37]">
                            {countdown.days}d : {countdown.hours}h :{" "}
                            {countdown.minutes}m : {countdown.seconds}s
                          </span>
                        ) : (
                          <span className="text-zinc-500">Ended</span>
                        )}
                      </div>

                      <div className="pr-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                            row.status === "LIVE"
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                              : row.status === "SCHEDULED"
                              ? "bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]"
                              : row.status === "EXPIRED"
                              ? "bg-red-500/15 border-red-500/40 text-red-300"
                              : "bg-zinc-800 border-white/10 text-zinc-400"
                          }`}
                        >
                          {row.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            isCombo
                              ? toggleComboStatus(row.id)
                              : toggleOfferStatus(row.id)
                          }
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            row.isActive
                              ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                              : "bg-zinc-800 border-white/10 text-zinc-400"
                          }`}
                        >
                          {row.isActive ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            isCombo
                              ? setComboModal({ open: true, editing: row.combo })
                              : setOfferModal({ open: true, editing: row.offer })
                          }
                          className="p-1.5 rounded-lg bg-[#16161C] border border-white/10 text-zinc-300 hover:text-[#d4af37] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            isCombo
                              ? deleteCombo(row.id)
                              : deleteOffer(row.id)
                          }
                          className="p-1.5 rounded-lg bg-[#16161C] border border-white/10 text-zinc-400 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Timed Offer Modal */}
      {offerModal.open && (
        <OfferFormModal
          editingOffer={offerModal.editing}
          onClose={() => setOfferModal({ open: false, editing: null })}
          onSave={saveOffer}
        />
      )}

      {/* Create / Edit Combo Pack Modal */}
      {comboModal.open && (
        <ComboFormModal
          editingCombo={comboModal.editing}
          onClose={() => setComboModal({ open: false, editing: null })}
          onSave={saveCombo}
        />
      )}
    </div>
  );
}
