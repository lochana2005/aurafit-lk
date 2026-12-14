"use client";

import React, { useEffect, useState } from "react";
import {
  MessageSquare,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Plus,
  X,
  Mail,
  BellRing,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { PasswordInput } from "@/components/ui/PasswordInput";

interface WhatsAppFormState {
  whatsappApiEnabled: boolean;
  whatsappProvider: "gateway" | "meta";
  whatsappGatewayUrl: string;
  whatsappGatewayToken: string;
  whatsappPhoneNumberId: string;
  whatsappAccessToken: string;
  whatsappTemplateName: string;
  whatsappSupportNumber: string;
  whatsappNotifyOrderPlaced: boolean;
  whatsappNotifyDispatched: boolean;
  whatsappNotifyCancelled: boolean;
  adminAlertEmails: string[];
  adminAlertWhatsApps: string[];
}

const INITIAL_STATE: WhatsAppFormState = {
  whatsappApiEnabled: false,
  whatsappProvider: "gateway",
  whatsappGatewayUrl: "",
  whatsappGatewayToken: "",
  whatsappPhoneNumberId: "",
  whatsappAccessToken: "",
  whatsappTemplateName: "",
  whatsappSupportNumber: "",
  whatsappNotifyOrderPlaced: true,
  whatsappNotifyDispatched: true,
  whatsappNotifyCancelled: true,
  adminAlertEmails: [],
  adminAlertWhatsApps: [],
};

export default function WhatsAppSettingsPanel() {
  const { showToast } = useToast();
  const [form, setForm] = useState<WhatsAppFormState>(INITIAL_STATE);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [testPhone, setTestPhone] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPhone, setNewAdminPhone] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/whatsapp", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (res.ok && data.setting) {
          setForm({
            whatsappApiEnabled: Boolean(data.setting.whatsappApiEnabled),
            whatsappProvider:
              data.setting.whatsappProvider === "meta" ? "meta" : "gateway",
            whatsappGatewayUrl: data.setting.whatsappGatewayUrl ?? "",
            whatsappGatewayToken: data.setting.whatsappGatewayToken ?? "",
            whatsappPhoneNumberId: data.setting.whatsappPhoneNumberId ?? "",
            whatsappAccessToken: data.setting.whatsappAccessToken ?? "",
            whatsappTemplateName: data.setting.whatsappTemplateName ?? "",
            whatsappSupportNumber: data.setting.whatsappSupportNumber ?? "",
            whatsappNotifyOrderPlaced:
              typeof data.setting.whatsappNotifyOrderPlaced === "boolean"
                ? data.setting.whatsappNotifyOrderPlaced
                : true,
            whatsappNotifyDispatched:
              typeof data.setting.whatsappNotifyDispatched === "boolean"
                ? data.setting.whatsappNotifyDispatched
                : true,
            whatsappNotifyCancelled:
              typeof data.setting.whatsappNotifyCancelled === "boolean"
                ? data.setting.whatsappNotifyCancelled
                : true,
            adminAlertEmails: Array.isArray(data.setting.adminAlertEmails)
              ? data.setting.adminAlertEmails
              : [],
            adminAlertWhatsApps: Array.isArray(data.setting.adminAlertWhatsApps)
              ? data.setting.adminAlertWhatsApps
              : [],
          });
        }
      } catch (err) {
        console.error("Failed to load WhatsApp settings:", err);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFeedback(null);
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/whatsapp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to save WhatsApp & alert settings.";
        setFeedback({ type: "error", text: msg });
        showToast({ type: "error", title: "Save Failed", subtitle: msg });
        return;
      }
      setFeedback({
        type: "success",
        text: "WhatsApp gateway & multi-admin alert settings saved to MySQL.",
      });
      showToast({
        type: "gold",
        title: "WhatsApp & Alerts Saved",
        subtitle: "Gateway credentials and admin recipients updated.",
      });
    } catch {
      setFeedback({ type: "error", text: "Network error while saving." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!testPhone.trim()) {
      setFeedback({ type: "error", text: "Enter a recipient WhatsApp number." });
      return;
    }
    setIsTesting(true);
    try {
      const res = await fetch("/api/admin/whatsapp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: testPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Test WhatsApp failed.";
        setFeedback({ type: "error", text: msg });
        showToast({ type: "error", title: "Test Failed", subtitle: msg });
        return;
      }
      setFeedback({ type: "success", text: data.message });
      showToast({ type: "gold", title: "Test WhatsApp Sent", subtitle: data.message });
    } catch {
      setFeedback({ type: "error", text: "Network error during test." });
    } finally {
      setIsTesting(false);
    }
  };

  const handleAddAdminEmail = () => {
    const clean = newAdminEmail.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      showToast({
        type: "error",
        title: "Invalid Email",
        subtitle: "Enter a valid admin email address.",
      });
      return;
    }
    if (!form.adminAlertEmails.includes(clean)) {
      setForm((prev) => ({
        ...prev,
        adminAlertEmails: [...prev.adminAlertEmails, clean],
      }));
    }
    setNewAdminEmail("");
  };

  const handleAddAdminPhone = () => {
    const digits = newAdminPhone.replace(/\D/g, "");
    if (!digits || digits.length < 9) {
      showToast({
        type: "error",
        title: "Invalid Number",
        subtitle: "Enter a valid Sri Lankan WhatsApp number.",
      });
      return;
    }
    const formatted = digits.startsWith("94")
      ? `+${digits}`
      : digits.startsWith("0")
      ? `+94${digits.slice(1)}`
      : `+94${digits}`;
    if (!form.adminAlertWhatsApps.includes(formatted)) {
      setForm((prev) => ({
        ...prev,
        adminAlertWhatsApps: [...prev.adminAlertWhatsApps, formatted],
      }));
    }
    setNewAdminPhone("");
  };

  if (isLoading) {
    return (
      <div className="bg-[#111115] border border-white/10 rounded-2xl p-6 flex items-center justify-center gap-3 text-sm text-zinc-400">
        <Loader2 className="w-4 h-4 animate-spin text-[#E2C275]" />
        <span>Loading WhatsApp &amp; Alert settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Card 1: WhatsApp Automation & Gateway Config */}
      <form
        onSubmit={handleSave}
        className="bg-[#111115] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#E2C275]" />
              <h2 className="text-base font-bold uppercase tracking-wider text-white">
                WhatsApp Automation &amp; Gateway Config
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Enable automated WhatsApp notifications via Standard Gateway or Meta Cloud API.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                whatsappApiEnabled: !prev.whatsappApiEnabled,
              }))
            }
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer self-start sm:self-center ${
              form.whatsappApiEnabled
                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
                : "bg-[#16161C] text-zinc-400 border-white/10"
            }`}
          >
            {form.whatsappApiEnabled ? "AUTO-SEND ON" : "AUTO-SEND OFF"}
          </button>
        </div>

        {feedback && (
          <div
            className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs border ${
              feedback.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-red-500/10 border-red-500/30 text-red-300"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Provider Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              id: "gateway" as const,
              title: "Standard WhatsApp Gateway / Webhook",
              desc: "UltraMsg, Green-API, CallMeBot, or custom webhook",
            },
            {
              id: "meta" as const,
              title: "Meta Official Cloud API",
              desc: "graph.facebook.com v21.0 Business Platform",
            },
          ].map((prov) => (
            <button
              key={prov.id}
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, whatsappProvider: prov.id }))
              }
              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                form.whatsappProvider === prov.id
                  ? "bg-[#E2C275]/10 border-[#E2C275]/50 text-white"
                  : "bg-[#09090B] border-white/10 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-[#E2C275]">
                {prov.title}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">{prov.desc}</p>
            </button>
          ))}
        </div>

        {form.whatsappProvider === "gateway" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Gateway API Endpoint URL
              </label>
              <input
                type="url"
                value={form.whatsappGatewayUrl}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    whatsappGatewayUrl: e.target.value,
                  }))
                }
                placeholder="https://api.ultramsg.com/instance.../messages/chat"
                className="w-full h-12 bg-[#09090B] border border-white/12 focus:border-[#E2C275] rounded-xl px-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                API Token / Key
              </label>
              <PasswordInput
                value={form.whatsappGatewayToken}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    whatsappGatewayToken: e.target.value,
                  }))
                }
                placeholder="Gateway secret token"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Phone Number ID
              </label>
              <input
                type="text"
                value={form.whatsappPhoneNumberId}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    whatsappPhoneNumberId: e.target.value,
                  }))
                }
                placeholder="e.g. 104293847561234"
                className="w-full h-12 bg-[#09090B] border border-white/12 focus:border-[#E2C275] rounded-xl px-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Permanent Access Token
              </label>
              <PasswordInput
                value={form.whatsappAccessToken}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    whatsappAccessToken: e.target.value,
                  }))
                }
                placeholder="EAA..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Approved Template Name
              </label>
              <input
                type="text"
                value={form.whatsappTemplateName}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    whatsappTemplateName: e.target.value,
                  }))
                }
                placeholder="order_status_update"
                className="w-full h-12 bg-[#09090B] border border-white/12 focus:border-[#E2C275] rounded-xl px-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none font-mono"
              />
            </div>
          </div>
        )}

        {/* Customer Support Contact WhatsApp Number */}
        <div className="rounded-xl bg-[#09090B] border border-white/10 p-4">
          <label className="block text-sm font-medium text-zinc-200 mb-2">
            Customer Support Contact WhatsApp Number
          </label>
          <input
            type="text"
            value={form.whatsappSupportNumber}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, whatsappSupportNumber: e.target.value }))
            }
            placeholder="+94 7X XXX XXXX"
            className="w-full h-11 rounded-xl bg-[#111115] border border-white/15 px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#E2C275] focus:outline-none transition-colors"
          />
          <p className="mt-2 text-xs text-zinc-400">
            Displayed at the bottom of automated order messages so customers know not to reply to the bot number and where to contact support.
          </p>
        </div>

        {/* Event Switches */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              key: "whatsappNotifyOrderPlaced" as const,
              label: "Customer Order Placed",
            },
            {
              key: "whatsappNotifyDispatched" as const,
              label: "Order Dispatched (Tracking # + Link)",
            },
            {
              key: "whatsappNotifyCancelled" as const,
              label: "Order Cancelled",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2.5 p-3 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-200 cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={form[item.key]}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, [item.key]: e.target.checked }))
                }
                className="accent-[#E2C275] w-4 h-4 rounded cursor-pointer"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        {/* Live Test Tool */}
        <div className="pt-3 border-t border-white/10 space-y-2.5">
          <label className="text-xs font-bold uppercase tracking-wider text-zinc-300 block">
            Live WhatsApp Connection Test
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="tel"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="+94 7X XXX XXXX"
              className="flex-1 h-11 bg-[#09090B] border border-white/10 focus:border-[#E2C275] rounded-xl px-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none font-mono"
            />
            <button
              type="button"
              disabled={isTesting}
              onClick={handleSendTest}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#16161C] hover:bg-[#1E1E26] border border-emerald-500/40 text-emerald-400 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isTesting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{isTesting ? "Sending..." : "Send Test WhatsApp"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Card 2: Multi-Admin Order Alert Recipients */}
      <div className="bg-[#111115] border border-[#E2C275]/25 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-[#E2C275]" />
            <h2 className="text-base font-bold uppercase tracking-wider text-white">
              Multi-Admin Order Alert Recipients
            </h2>
          </div>
          <p className="text-xs text-zinc-400">
            Configure multiple admin emails &amp; WhatsApp numbers to receive instant alerts whenever a customer places an order.
          </p>
        </div>

        {/* Admin Notification Emails */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-[#E2C275]" />
            <span>Admin Notification Emails</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddAdminEmail();
                }
              }}
              placeholder="admin@lironfit.lk"
              className="flex-1 h-11 bg-[#09090B] border border-white/12 focus:border-[#E2C275] rounded-xl px-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddAdminEmail}
              className="h-11 px-4 rounded-xl bg-[#16161C] border border-white/15 hover:border-[#E2C275]/60 text-xs font-bold uppercase tracking-wider text-[#E2C275] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Email</span>
            </button>
          </div>

          {form.adminAlertEmails.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {form.adminAlertEmails.map((em) => (
                <span
                  key={em}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#09090B] border border-[#E2C275]/35 text-xs text-zinc-200"
                >
                  <span>{em}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        adminAlertEmails: prev.adminAlertEmails.filter(
                          (x) => x !== em
                        ),
                      }))
                    }
                    className="text-zinc-400 hover:text-red-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Admin Notification WhatsApp Numbers */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
            <span>Admin Notification WhatsApp Numbers</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="tel"
              value={newAdminPhone}
              onChange={(e) => setNewAdminPhone(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddAdminPhone();
                }
              }}
              placeholder="+94 7X XXX XXXX"
              className="flex-1 h-11 bg-[#09090B] border border-white/12 focus:border-[#E2C275] rounded-xl px-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none font-mono"
            />
            <button
              type="button"
              onClick={handleAddAdminPhone}
              className="h-11 px-4 rounded-xl bg-[#16161C] border border-white/15 hover:border-[#E2C275]/60 text-xs font-bold uppercase tracking-wider text-[#E2C275] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Number</span>
            </button>
          </div>

          {form.adminAlertWhatsApps.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {form.adminAlertWhatsApps.map((ph) => (
                <span
                  key={ph}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#09090B] border border-emerald-500/35 text-xs font-mono text-emerald-300"
                >
                  <span>{ph}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        adminAlertWhatsApps: prev.adminAlertWhatsApps.filter(
                          (x) => x !== ph
                        ),
                      }))
                    }
                    className="text-zinc-400 hover:text-red-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-white/10">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>
              {isSaving ? "Saving..." : "Save WhatsApp & Alert Settings"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
