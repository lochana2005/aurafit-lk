"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Truck,
  CreditCard,
  Store,
  Boxes,
  Save,
  Check,
  Plus,
  Trash2,
  Pencil,
  X,
  PackageCheck,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import {
  AdminSettingsState,
  INITIAL_SETTINGS,
  CourierPartner,
  FeeValueType,
  FeeAppliesTo,
} from "@/data/settingsSchema";
import { formatLKR } from "@/lib/pricing";
import SmtpSettingsPanel from "@/components/admin/SmtpSettingsPanel";

type SettingsTab =
  | "DELIVERY & FEES"
  | "COURIER SERVICES"
  | "PAYMENTS & BANK"
  | "STORE & RECEIPTS"
  | "STOCK & SYSTEM"
  | "SMTP & EMAIL";

function AdminSettingsContent() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<SettingsTab>(() =>
    searchParams.get("tab") === "smtp" ? "SMTP & EMAIL" : "DELIVERY & FEES"
  );

  useEffect(() => {
    if (searchParams.get("tab") === "smtp") {
      setActiveTab("SMTP & EMAIL");
    }
  }, [searchParams]);
  const [settings, setSettings] =
    useState<AdminSettingsState>(INITIAL_SETTINGS);
  const [savedRecently, setSavedRecently] = useState(false);

  // New Custom Fee draft
  const [newFeeName, setNewFeeName] = useState("");
  const [newFeeType, setNewFeeType] = useState<FeeValueType>("fixed_lkr");
  const [newFeeVal, setNewFeeVal] = useState("500");
  const [newFeeApplies, setNewFeeApplies] =
    useState<FeeAppliesTo>("All Orders");

  // Courier Modal state
  const [courierModal, setCourierModal] = useState<{
    open: boolean;
    editing: CourierPartner | null;
  }>({ open: false, editing: null });
  const [cName, setCName] = useState("");
  const [cHotline, setCHotline] = useState("");
  const [cRate, setCRate] = useState("450");
  const [cTrackUrl, setCTrackUrl] = useState("");

  const handleSaveAll = () => {
    setSavedRecently(true);
    setTimeout(() => setSavedRecently(false), 2000);
    showToast({
      type: "gold",
      title: "Settings Saved",
      subtitle: "Store & operations configuration updated.",
    });
  };

  const handleAddCustomFee = () => {
    if (!newFeeName.trim()) return;
    setSettings((prev) => ({
      ...prev,
      customFees: [
        ...prev.customFees,
        {
          id: `fee_${Date.now()}`,
          name: newFeeName.trim(),
          feeType: newFeeType,
          value: Math.max(0, Number(newFeeVal) || 0),
          appliesTo: newFeeApplies,
          isActive: true,
        },
      ],
    }));
    setNewFeeName("");
  };

  const openCourierModal = (editing: CourierPartner | null) => {
    setCName(editing?.name || "");
    setCHotline(editing?.hotline || "");
    setCRate(String(editing?.baseRateLkr ?? 450));
    setCTrackUrl(
      editing?.trackingUrlTemplate || "https://track.courier.lk/{waybill}"
    );
    setCourierModal({ open: true, editing });
  };

  const handleSaveCourier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    setSettings((prev) => {
      if (courierModal.editing) {
        return {
          ...prev,
          couriers: prev.couriers.map((c) =>
            c.id === courierModal.editing?.id
              ? {
                  ...c,
                  name: cName.trim(),
                  hotline: cHotline.trim(),
                  baseRateLkr: Math.max(0, Number(cRate) || 0),
                  trackingUrlTemplate: cTrackUrl.trim(),
                }
              : c
          ),
        };
      }
      return {
        ...prev,
        couriers: [
          ...prev.couriers,
          {
            id: `cour_${Date.now()}`,
            name: cName.trim(),
            hotline: cHotline.trim() || "+94 11 000 0000",
            baseRateLkr: Math.max(0, Number(cRate) || 0),
            trackingUrlTemplate:
              cTrackUrl.trim() || "https://track.courier.lk/{waybill}",
            isDefault: false,
            isActive: true,
          },
        ],
      };
    });
    setCourierModal({ open: false, editing: null });
  };

  return (
    <div className="-m-4 sm:-m-6 lg:-m-8 h-[calc(100vh-4rem)] flex flex-col overflow-hidden bg-[#09090B]">
      {/* Pinned Top Settings Header */}
      <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#09090B] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              "DELIVERY & FEES",
              "COURIER SERVICES",
              "PAYMENTS & BANK",
              "STORE & RECEIPTS",
              "STOCK & SYSTEM",
              "SMTP & EMAIL",
            ] as SettingsTab[]
          ).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider cursor-pointer ${
                activeTab === t ? "btn-aurafit-gold" : "btn-aurafit-dark"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {activeTab !== "SMTP & EMAIL" && (
          <button
            type="button"
            onClick={handleSaveAll}
            className="px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider btn-aurafit-gold inline-flex items-center gap-2 cursor-pointer"
          >
          {savedRecently ? (
            <>
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>SETTINGS SAVED</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>SAVE CHANGES</span>
            </>
          )}
          </button>
        )}
      </div>

      {/* Scrollable Settings Canvas */}
      <div
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 scrollbar-thin"
      >
        {/* TAB 1: DELIVERY & FEES */}
        {activeTab === "DELIVERY & FEES" && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* Delivery Zone Pricing Card */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] p-6 space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-white/[0.08]">
                <Truck className="w-4 h-4 text-[#d4af37]" />
                <h2 className="text-base font-bold uppercase tracking-wider text-white font-heading">
                  Delivery Zone Pricing (LKR)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-300">
                    Colombo City (1–24)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settings.deliveryZones.colomboCity}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        deliveryZones: {
                          ...prev.deliveryZones,
                          colomboCity: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-300">
                    Suburbs &amp; Gampaha
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settings.deliveryZones.colomboSuburbsGampaha}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        deliveryZones: {
                          ...prev.deliveryZones,
                          colomboSuburbsGampaha: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-300">
                    Islandwide Outstation
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settings.deliveryZones.islandwideOutstation}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        deliveryZones: {
                          ...prev.deliveryZones,
                          islandwideOutstation: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.08]">
                <div className="p-3.5 rounded-xl bg-[#16161C] border border-white/8 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Enable Free Delivery
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((p) => ({
                          ...p,
                          freeDeliveryEnabled: !p.freeDeliveryEnabled,
                        }))
                      }
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase border cursor-pointer ${
                        settings.freeDeliveryEnabled
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                          : "bg-zinc-800 border-white/10 text-zinc-400"
                      }`}
                    >
                      {settings.freeDeliveryEnabled ? "ON" : "OFF"}
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    disabled={!settings.freeDeliveryEnabled}
                    value={settings.freeDeliveryThresholdLkr}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        freeDeliveryThresholdLkr: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/10 text-xs font-mono text-white disabled:opacity-40"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-[#16161C] border border-white/8 space-y-2">
                  <label className="text-xs font-bold text-white block">
                    COD Surcharge (LKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settings.codSurchargeLkr}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        codSurchargeLkr: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/10 text-xs font-mono text-white"
                  />
                </div>
              </div>
            </div>

            {/* Handling Fee & Custom Charges */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-[#d4af37]" />
                  <h2 className="text-base font-bold uppercase tracking-wider text-white font-heading">
                    Handling &amp; Custom Fees
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((p) => ({
                      ...p,
                      handlingFee: {
                        ...p.handlingFee,
                        enabled: !p.handlingFee.enabled,
                      },
                    }))
                  }
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                    settings.handlingFee.enabled
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-zinc-800 border-white/10 text-zinc-400"
                  }`}
                >
                  Handling Fee: {settings.handlingFee.enabled ? "ON" : "OFF"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select
                  disabled={!settings.handlingFee.enabled}
                  value={settings.handlingFee.feeType}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      handlingFee: {
                        ...p.handlingFee,
                        feeType: e.target.value as FeeValueType,
                      },
                    }))
                  }
                  className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white disabled:opacity-40"
                >
                  <option value="fixed_lkr">Fixed LKR</option>
                  <option value="percentage">Percentage (%)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  disabled={!settings.handlingFee.enabled}
                  value={settings.handlingFee.value}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      handlingFee: {
                        ...p.handlingFee,
                        value: Number(e.target.value),
                      },
                    }))
                  }
                  className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs font-mono text-white disabled:opacity-40"
                />
              </div>

              {/* + ADD CUSTOM FEE Builder */}
              <div className="pt-3 border-t border-white/[0.08] space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#d4af37] block">
                  + Add Custom Fee
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newFeeName}
                    onChange={(e) => setNewFeeName(e.target.value)}
                    placeholder="e.g. Gift Box Packaging"
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white"
                  />
                  <select
                    value={newFeeType}
                    onChange={(e) =>
                      setNewFeeType(e.target.value as FeeValueType)
                    }
                    className="sm:col-span-2 px-2 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white"
                  >
                    <option value="fixed_lkr">LKR</option>
                    <option value="percentage">%</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={newFeeVal}
                    onChange={(e) => setNewFeeVal(e.target.value)}
                    className="sm:col-span-2 px-2 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs font-mono text-white"
                  />
                  <select
                    value={newFeeApplies}
                    onChange={(e) =>
                      setNewFeeApplies(e.target.value as FeeAppliesTo)
                    }
                    className="sm:col-span-2 px-2 py-2 rounded-lg bg-[#16161C] border border-white/10 text-[11px] text-white"
                  >
                    <option value="All Orders">All</option>
                    <option value="COD Only">COD</option>
                    <option value="Express Only">Express</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCustomFee}
                    className="sm:col-span-1 py-2 rounded-lg btn-aurafit-gold flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  {settings.customFees.map((fee) => (
                    <div
                      key={fee.id}
                      className="px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/8 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-white block truncate">
                          {fee.name}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400">
                          {fee.feeType === "fixed_lkr"
                            ? formatLKR(fee.value, false)
                            : `${fee.value}%`}{" "}
                          · {fee.appliesTo}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setSettings((p) => ({
                              ...p,
                              customFees: p.customFees.map((f) =>
                                f.id === fee.id
                                  ? { ...f, isActive: !f.isActive }
                                  : f
                              ),
                            }))
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border cursor-pointer ${
                            fee.isActive
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                              : "bg-zinc-800 border-white/10 text-zinc-400"
                          }`}
                        >
                          {fee.isActive ? "Active" : "Off"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSettings((p) => ({
                              ...p,
                              customFees: p.customFees.filter(
                                (f) => f.id !== fee.id
                              ),
                            }))
                          }
                          className="text-zinc-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COURIER SERVICES */}
        {activeTab === "COURIER SERVICES" && (
          <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <div>
                <h2 className="text-base font-bold uppercase tracking-wider text-white font-heading">
                  Sri Lankan Courier Partners
                </h2>
                <p className="text-xs text-zinc-400">
                  Manage dispatch couriers, base rates, and tracking URL templates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCourierModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider btn-aurafit-gold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ADD COURIER SERVICE</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {settings.couriers.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-xl bg-[#16161C] border border-white/10 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white uppercase font-heading">
                          {c.name}
                        </h3>
                        {c.isDefault && (
                          <span className="px-2 py-0.5 rounded bg-[#d4af37]/20 border border-[#d4af37]/40 text-[9px] font-black text-[#d4af37] uppercase">
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono text-zinc-400 mt-0.5">
                        {c.hotline} · Base: {formatLKR(c.baseRateLkr, false)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSettings((p) => ({
                          ...p,
                          couriers: p.couriers.map((x) =>
                            x.id === c.id ? { ...x, isActive: !x.isActive } : x
                          ),
                        }))
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                        c.isActive
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                          : "bg-zinc-800 border-white/10 text-zinc-400"
                      }`}
                    >
                      {c.isActive ? "Active" : "Disabled"}
                    </button>
                  </div>

                  <p className="text-[11px] font-mono text-zinc-500 truncate">
                    {c.trackingUrlTemplate}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((p) => ({
                          ...p,
                          couriers: p.couriers.map((x) => ({
                            ...x,
                            isDefault: x.id === c.id,
                          })),
                        }))
                      }
                      className="text-[11px] font-bold text-[#d4af37] hover:underline cursor-pointer"
                    >
                      {c.isDefault ? "Default Partner ✓" : "Set as Default"}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openCourierModal(c)}
                        className="p-1.5 rounded-lg bg-[#09090B] border border-white/10 text-zinc-300 hover:text-[#d4af37] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((p) => ({
                            ...p,
                            couriers: p.couriers.filter((x) => x.id !== c.id),
                          }))
                        }
                        className="p-1.5 rounded-lg bg-[#09090B] border border-white/10 text-zinc-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PAYMENTS & BANK */}
        {activeTab === "PAYMENTS & BANK" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Card + KOKO */}
            <div className="space-y-5">
              <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold uppercase text-white font-heading flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#d4af37]" />
                    Card Payments (PayHere / Stripe)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        payments: {
                          ...p.payments,
                          cardEnabled: !p.payments.cardEnabled,
                        },
                      }))
                    }
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                      settings.payments.cardEnabled
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-zinc-800 border-white/10 text-zinc-400"
                    }`}
                  >
                    {settings.payments.cardEnabled ? "Active" : "Disabled"}
                  </button>
                </div>
                <input
                  type="text"
                  value={settings.payments.cardMerchantId}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      payments: { ...p.payments, cardMerchantId: e.target.value },
                    }))
                  }
                  placeholder="Merchant ID"
                  className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs font-mono text-white"
                />
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold uppercase text-white font-heading">
                    KOKO 3x Buy Now Pay Later
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        payments: {
                          ...p.payments,
                          kokoEnabled: !p.payments.kokoEnabled,
                        },
                      }))
                    }
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                      settings.payments.kokoEnabled
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-zinc-800 border-white/10 text-zinc-400"
                    }`}
                  >
                    {settings.payments.kokoEnabled ? "Active" : "Disabled"}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      KOKO Fee (%)
                    </label>
                    <input
                      type="number"
                      value={settings.payments.kokoFeePercent}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          payments: {
                            ...p.payments,
                            kokoFeePercent: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Min Order (LKR)
                    </label>
                    <input
                      type="number"
                      value={settings.payments.kokoMinLkr}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          payments: {
                            ...p.payments,
                            kokoMinLkr: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Max Order (LKR)
                    </label>
                    <input
                      type="number"
                      value={settings.payments.kokoMaxLkr}
                      onChange={(e) =>
                        setSettings((p) => ({
                          ...p,
                          payments: {
                            ...p.payments,
                            kokoMaxLkr: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bank Transfer + COD */}
            <div className="space-y-5">
              <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold uppercase text-white font-heading">
                    Bank Transfer / Deposit
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        payments: {
                          ...p.payments,
                          bankEnabled: !p.payments.bankEnabled,
                        },
                      }))
                    }
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                      settings.payments.bankEnabled
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-zinc-800 border-white/10 text-zinc-400"
                    }`}
                  >
                    {settings.payments.bankEnabled ? "Active" : "Disabled"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <input
                    type="text"
                    value={settings.payments.bankName}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        payments: { ...p.payments, bankName: e.target.value },
                      }))
                    }
                    placeholder="Bank Name"
                    className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-white"
                  />
                  <input
                    type="text"
                    value={settings.payments.bankAccountHolder}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        payments: {
                          ...p.payments,
                          bankAccountHolder: e.target.value,
                        },
                      }))
                    }
                    placeholder="Account Holder"
                    className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-white"
                  />
                  <input
                    type="text"
                    value={settings.payments.bankAccountNumber}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        payments: {
                          ...p.payments,
                          bankAccountNumber: e.target.value,
                        },
                      }))
                    }
                    placeholder="Account Number"
                    className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                  />
                  <input
                    type="text"
                    value={settings.payments.bankBranch}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        payments: { ...p.payments, bankBranch: e.target.value },
                      }))
                    }
                    placeholder="Branch"
                    className="px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-white"
                  />
                </div>
                <input
                  type="text"
                  value={settings.payments.bankWhatsappSlipNumber}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      payments: {
                        ...p.payments,
                        bankWhatsappSlipNumber: e.target.value,
                      },
                    }))
                  }
                  placeholder="WhatsApp Slip Upload Number"
                  className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs font-mono text-white"
                />
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold uppercase text-white font-heading">
                    Cash on Delivery (COD)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        payments: {
                          ...p.payments,
                          codEnabled: !p.payments.codEnabled,
                        },
                      }))
                    }
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase border cursor-pointer ${
                      settings.payments.codEnabled
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        : "bg-zinc-800 border-white/10 text-zinc-400"
                    }`}
                  >
                    {settings.payments.codEnabled ? "Active" : "Disabled"}
                  </button>
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                    Maximum COD Order Limit (LKR)
                  </label>
                  <input
                    type="number"
                    value={settings.payments.codMaxOrderLkr}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        payments: {
                          ...p.payments,
                          codMaxOrderLkr: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs font-mono text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STORE & RECEIPTS */}
        {activeTab === "STORE & RECEIPTS" && (
          <div className="max-w-3xl rounded-xl border border-white/[0.08] bg-[#0e0e12] p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-white/[0.08]">
              <Store className="w-4 h-4 text-[#d4af37]" />
              <h2 className="text-base font-bold uppercase tracking-wider text-white font-heading">
                Storefront &amp; Bill Identity
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="text-[11px] text-zinc-400 uppercase block mb-1">
                  Store Name
                </label>
                <input
                  type="text"
                  value={settings.storeIdentity.storeName}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      storeIdentity: {
                        ...p.storeIdentity,
                        storeName: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161C] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 uppercase block mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  value={settings.storeIdentity.email}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      storeIdentity: {
                        ...p.storeIdentity,
                        email: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161C] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 uppercase block mb-1">
                  Support Hotline
                </label>
                <input
                  type="text"
                  value={settings.storeIdentity.hotline}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      storeIdentity: {
                        ...p.storeIdentity,
                        hotline: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 uppercase block mb-1">
                  WhatsApp Concierge
                </label>
                <input
                  type="text"
                  value={settings.storeIdentity.whatsapp}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      storeIdentity: {
                        ...p.storeIdentity,
                        whatsapp: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] text-zinc-400 uppercase block mb-1">
                  Top Announcement Bar Text
                </label>
                <input
                  type="text"
                  value={settings.storeIdentity.announcementText}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      storeIdentity: {
                        ...p.storeIdentity,
                        announcementText: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161C] border border-white/10 text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] text-zinc-400 uppercase block mb-1">
                  Warehouse / Dispatch Address (Bills &amp; Waybills)
                </label>
                <textarea
                  rows={2}
                  value={settings.storeIdentity.warehouseAddress}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      storeIdentity: {
                        ...p.storeIdentity,
                        warehouseAddress: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161C] border border-white/10 text-white resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: STOCK & SYSTEM */}
        {activeTab === "STOCK & SYSTEM" && (
          <div className="max-w-3xl rounded-xl border border-white/[0.08] bg-[#0e0e12] p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-white/[0.08]">
              <Boxes className="w-4 h-4 text-[#d4af37]" />
              <h2 className="text-base font-bold uppercase tracking-wider text-white font-heading">
                Inventory &amp; Verification Controls
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] text-zinc-400 uppercase block mb-1">
                  Low-Stock Warning Threshold (Units)
                </label>
                <input
                  type="number"
                  min={1}
                  value={settings.stockSystem.lowStockThreshold}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      stockSystem: {
                        ...p.stockSystem,
                        lowStockThreshold: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                />
              </div>

              <div>
                <label className="text-[11px] text-zinc-400 uppercase block mb-1">
                  Out-of-Stock Product Visibility
                </label>
                <select
                  value={settings.stockSystem.outOfStockVisibility}
                  onChange={(e) =>
                    setSettings((p) => ({
                      ...p,
                      stockSystem: {
                        ...p.stockSystem,
                        outOfStockVisibility: e.target.value as
                          | "show_badge"
                          | "hide_storefront",
                      },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#16161C] border border-white/10 text-white"
                >
                  <option value="show_badge">
                    Show &ldquo;Out of Stock&rdquo; Badge
                  </option>
                  <option value="hide_storefront">Hide from Storefront</option>
                </select>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#16161C] border border-white/8 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-white uppercase">
                  QR Batch Authenticity Verification
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Enable global QR batch verification console at /verify
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSettings((p) => ({
                    ...p,
                    stockSystem: {
                      ...p.stockSystem,
                      qrVerificationEnabled:
                        !p.stockSystem.qrVerificationEnabled,
                    },
                  }))
                }
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                  settings.stockSystem.qrVerificationEnabled
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                    : "bg-zinc-800 border-white/10 text-zinc-400"
                }`}
              >
                {settings.stockSystem.qrVerificationEnabled ? "ENABLED" : "OFF"}
              </button>
            </div>
          </div>
        )}

        {activeTab === "SMTP & EMAIL" && <SmtpSettingsPanel />}
      </div>

      {/* Add / Edit Courier Service Modal */}
      {courierModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={handleSaveCourier}
            data-lenis-prevent
            className="w-full max-w-md bg-[#111115] border border-[#d4af37]/35 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-lg font-black uppercase text-white font-heading">
                {courierModal.editing
                  ? "Edit Courier Service"
                  : "Add Courier Service"}
              </h3>
              <button
                type="button"
                onClick={() => setCourierModal({ open: false, editing: null })}
                className="p-1.5 rounded-lg bg-[#16161C] text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] text-zinc-300 uppercase block mb-1">
                  Courier Name *
                </label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="e.g. PromptX Courier"
                  className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-300 uppercase block mb-1">
                  Hotline
                </label>
                <input
                  type="text"
                  value={cHotline}
                  onChange={(e) => setCHotline(e.target.value)}
                  placeholder="+94 11 744 8800"
                  className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-300 uppercase block mb-1">
                  Default Base Rate (LKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cRate}
                  onChange={(e) => setCRate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-300 uppercase block mb-1">
                  Tracking URL Template
                </label>
                <input
                  type="text"
                  value={cTrackUrl}
                  onChange={(e) => setCTrackUrl(e.target.value)}
                  placeholder="https://track.promptx.lk/{waybill}"
                  className="w-full px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCourierModal({ open: false, editing: null })}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase btn-aurafit-dark cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold uppercase btn-aurafit-gold cursor-pointer"
              >
                Save Courier
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#09090B] flex items-center justify-center">
          <div className="w-7 h-7 border-2 border-[#E2C275] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AdminSettingsContent />
    </Suspense>
  );
}
