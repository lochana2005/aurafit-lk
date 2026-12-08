"use client";

import React, { useEffect, useState } from "react";
import {
  Mail,
  Server,
  Lock,
  Eye,
  EyeOff,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Save,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface SmtpFormState {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  hasPassword: boolean;
  fromName: string;
  fromEmail: string;
  isActive: boolean;
  updatedAt: string | null;
}

const INITIAL_SMTP_STATE: SmtpFormState = {
  host: "",
  port: 587,
  secure: false,
  username: "",
  password: "",
  hasPassword: false,
  fromName: "AuraFit.lk Concierge",
  fromEmail: "",
  isActive: true,
  updatedAt: null,
};

export default function SmtpSettingsPanel() {
  const { showToast } = useToast();
  const [form, setForm] = useState<SmtpFormState>(INITIAL_SMTP_STATE);
  const [configured, setConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [testEmail, setTestEmail] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function loadSmtp() {
      try {
        const res = await fetch("/api/admin/smtp", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        if (res.ok && data.setting) {
          setConfigured(Boolean(data.configured));
          setForm({
            host: data.setting.host ?? "",
            port: data.setting.port ?? 587,
            secure: Boolean(data.setting.secure),
            username: data.setting.username ?? "",
            password: data.setting.password ?? "",
            hasPassword: Boolean(data.setting.hasPassword),
            fromName: data.setting.fromName ?? "AuraFit.lk Concierge",
            fromEmail: data.setting.fromEmail ?? "",
            isActive:
              typeof data.setting.isActive === "boolean"
                ? data.setting.isActive
                : true,
            updatedAt: data.setting.updatedAt ?? null,
          });
          if (data.setting.fromEmail && !testEmail) {
            setTestEmail(data.setting.fromEmail);
          }
        }
      } catch (err) {
        console.error("Failed to load SMTP settings:", err);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadSmtp();
    return () => {
      active = false;
    };
  }, []);

  const applyPortPreset = (port: 587 | 465) => {
    setForm((prev) => ({
      ...prev,
      port,
      secure: port === 465,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSaving(true);

    try {
      const res = await fetch("/api/admin/smtp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          host: form.host,
          port: form.port,
          secure: form.secure,
          username: form.username,
          password: form.password,
          fromName: form.fromName,
          fromEmail: form.fromEmail,
          isActive: form.isActive,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        const msg = data.error || "Failed to save SMTP settings.";
        setFeedback({ type: "error", text: msg });
        showToast({ type: "error", title: "SMTP Save Failed", subtitle: msg });
        return;
      }

      setConfigured(true);
      setForm((prev) => ({
        ...prev,
        password: data.setting?.password ?? "••••••••",
        hasPassword: true,
        updatedAt: data.setting?.updatedAt ?? new Date().toISOString(),
      }));
      setShowPassword(false);
      setFeedback({
        type: "success",
        text: "SMTP relay configuration saved to MySQL (SMTP-DEFAULT).",
      });
      showToast({
        type: "gold",
        title: "SMTP Settings Saved",
        subtitle: "MySQL email relay configuration updated.",
      });
    } catch {
      const msg = "Network error while saving SMTP settings.";
      setFeedback({ type: "error", text: msg });
      showToast({ type: "error", title: "Connection Error", subtitle: msg });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!testEmail.trim()) {
      setFeedback({
        type: "error",
        text: "Enter a recipient email address to send a test email.",
      });
      return;
    }

    setIsTesting(true);
    try {
      const res = await fetch("/api/admin/smtp/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testEmail: testEmail.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        const msg = data.error || "Failed to deliver test email.";
        setFeedback({ type: "error", text: msg });
        showToast({ type: "error", title: "Test Email Failed", subtitle: msg });
        return;
      }

      const okMsg =
        data.message || `Test email successfully dispatched to ${testEmail}.`;
      setFeedback({ type: "success", text: okMsg });
      showToast({
        type: "gold",
        title: "Test Email Sent",
        subtitle: okMsg,
      });
    } catch {
      const msg = "Network error while sending test email.";
      setFeedback({ type: "error", text: msg });
      showToast({ type: "error", title: "Test Email Failed", subtitle: msg });
    } finally {
      setIsTesting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-[#111115] border border-white/10 rounded-2xl p-8 flex items-center justify-center gap-3 text-sm text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin text-[#E2C275]" />
        <span>Loading MySQL SMTP configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Main SMTP Configuration Form */}
      <form
        onSubmit={handleSave}
        className="bg-[#111115] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-[#E2C275]" />
              <h2 className="text-base font-bold uppercase tracking-wider text-white">
                Transactional SMTP & OTP Relay
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Stored in MySQL (<code className="text-[#E2C275]">SmtpSetting</code>) and used for 6-digit Forgot Password OTP delivery.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                configured && form.isActive
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : configured
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                  : "bg-zinc-800 text-zinc-400 border-white/10"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {configured
                ? form.isActive
                  ? "Active in MySQL"
                  : "Paused"
                : "Not Configured"}
            </span>

            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, isActive: !prev.isActive }))
              }
              className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                form.isActive
                  ? "bg-[#E2C275]/15 text-[#E2C275] border-[#E2C275]/40"
                  : "bg-[#16161C] text-zinc-400 border-white/10"
              }`}
            >
              {form.isActive ? "ENABLED" : "DISABLED"}
            </button>
          </div>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* SMTP Host */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              SMTP Host
            </label>
            <input
              type="text"
              value={form.host}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, host: e.target.value }))
              }
              placeholder="e.g. smtp.gmail.com or smtp.resend.com"
              className="w-full bg-[#16161C] border border-white/10 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          {/* SMTP Port + Presets */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-300">
                SMTP Port & Security
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPortPreset(587)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                    form.port === 587 && !form.secure
                      ? "bg-[#E2C275] text-black border-[#E2C275]"
                      : "bg-[#16161C] text-zinc-400 border-white/10 hover:text-white"
                  }`}
                >
                  587 TLS
                </button>
                <button
                  type="button"
                  onClick={() => applyPortPreset(465)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                    form.port === 465 && form.secure
                      ? "bg-[#E2C275] text-black border-[#E2C275]"
                      : "bg-[#16161C] text-zinc-400 border-white/10 hover:text-white"
                  }`}
                >
                  465 SSL
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1}
                max={65535}
                value={form.port}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    port: Number.parseInt(e.target.value, 10) || 587,
                  }))
                }
                className="w-32 bg-[#16161C] border border-white/10 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({ ...prev, secure: !prev.secure }))
                }
                className={`flex-1 flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  form.secure
                    ? "bg-[#E2C275]/10 border-[#E2C275]/40 text-[#E2C275]"
                    : "bg-[#16161C] border-white/10 text-zinc-300"
                }`}
              >
                <span>Direct SSL/TLS</span>
                <span className="font-mono uppercase">
                  {form.secure ? "ON (SSL)" : "STARTTLS"}
                </span>
              </button>
            </div>
          </div>

          {/* Username */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              SMTP Username
            </label>
            <input
              type="text"
              value={form.username}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, username: e.target.value }))
              }
              placeholder="e.g. concierge@aurafit.lk"
              className="w-full bg-[#16161C] border border-white/10 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 flex items-center justify-between">
              <span>SMTP Password / App Password</span>
              {form.hasPassword && (
                <span className="text-[10px] text-zinc-500 font-normal">
                  Leave masked to keep saved password
                </span>
              )}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, password: e.target.value }))
                }
                placeholder="Enter SMTP password or app password"
                className="w-full bg-[#16161C] border border-white/10 focus:border-[#E2C275] rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Sender Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Sender Display Name
            </label>
            <input
              type="text"
              value={form.fromName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, fromName: e.target.value }))
              }
              placeholder="AuraFit.lk Concierge"
              className="w-full bg-[#16161C] border border-white/10 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          {/* Sender Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Sender Email Address
            </label>
            <input
              type="email"
              value={form.fromEmail}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, fromEmail: e.target.value }))
              }
              placeholder="no-reply@aurafit.lk"
              className="w-full bg-[#16161C] border border-white/10 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="text-[11px] text-zinc-500">
            {form.updatedAt
              ? `Last updated: ${new Date(form.updatedAt).toLocaleString()}`
              : "Not yet persisted in MySQL."}
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSaving ? "Saving..." : "Save SMTP Settings"}</span>
          </button>
        </div>
      </form>

      {/* Send Test Email Card */}
      <form
        onSubmit={handleSendTest}
        className="bg-[#111115] border border-[#E2C275]/25 rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E2C275]/10 border border-[#E2C275]/30 flex items-center justify-center shrink-0 text-[#E2C275]">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Send Test Email
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Verifies your saved MySQL SMTP relay by dispatching a luxury AuraFit.lk diagnostic message. Save any edits above before testing.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="recipient@example.com"
            className="flex-1 bg-[#16161C] border border-white/10 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isTesting || !configured}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#16161C] hover:bg-[#1E1E26] border border-[#E2C275]/40 text-[#E2C275] text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isTesting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>{isTesting ? "Sending..." : "Send Test Email"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
