"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Lock, Mail, Trophy, Zap } from "lucide-react";

export default function PartnerLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/partner/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Invalid credentials. Try coach@aurafit.lk / Coach@2026");
        setSubmitting(false);
        return;
      }
      const cleaned = identifier.trim().toLowerCase();
      router.push(cleaned.includes("rohan") ? "/partner/dashboard?demo=rohan" : "/partner/dashboard");
    } catch {
      setError("Network error during partner login.");
      setSubmitting(false);
    }
  };

  const handleDemoSwitch = async (demo: "kasun" | "rohan") => {
    setSubmitting(true);
    await fetch("/api/partner/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ demo }),
    }).catch(() => {});
    router.push(`/partner/dashboard?demo=${demo}`);
  };

  return (
    <div className="min-h-screen w-full bg-[#09090B] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle Luxury Gold Radial Glow */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-[340px] bg-[#d4af37]/10 blur-[120px] rounded-full" />

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-baseline font-heading tracking-wider">
            <span className="text-3xl font-black text-white">AURAFIT</span>
            <span className="text-3xl font-black text-[#d4af37] ml-0.5">
              .LK
            </span>
          </div>
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/35 text-[10px] font-mono font-bold uppercase tracking-widest text-[#d4af37]">
              AURAFIT.LK • COACH &amp; PARTNER VAULT
            </span>
          </div>
        </div>

        {/* Login Card */}
        <div className="bg-[#0e0e12] border border-white/10 rounded-2xl p-6 sm:p-7 space-y-5 shadow-2xl">
          <div className="space-y-1">
            <h1 className="text-xl font-black uppercase tracking-wider text-white font-heading">
              Partner Sign In
            </h1>
            <p className="text-xs text-zinc-400">
              Track your promo referrals, VIP level milestones, and cashback payouts.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Email or Phone
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="kasun.coach@gmail.com or +94 77..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#d4af37]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider btn-aurafit-gold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Sign In to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 1-Click Demo Account Switchers */}
          <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block text-center">
              1-Click Demo Account Switchers
            </span>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoSwitch("kasun")}
              className="w-full min-h-[44px] p-3 rounded-xl bg-[#16161C] border border-[#d4af37]/30 hover:border-[#d4af37]/70 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Trophy className="w-4 h-4 text-[#d4af37] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white leading-snug break-words">
                    Demo 1: Coach Kasun (COACH10)
                  </div>
                  <div className="text-[10px] text-[#d4af37] font-mono leading-snug mt-0.5">
                    VIP LV Tasks ON · 5% Base
                  </div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoSwitch("rohan")}
              className="w-full min-h-[44px] p-3 rounded-xl bg-[#16161C] border border-white/10 hover:border-[#38BDF8]/50 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Zap className="w-4 h-4 text-[#38BDF8] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white leading-snug break-words">
                    Demo 2: Rohan Fitness (ROHAN1500)
                  </div>
                  <div className="text-[10px] text-zinc-400 font-mono leading-snug mt-0.5">
                    Standard Flat Rate · Rs. 1,000 / order
                  </div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            </button>
          </div>
        </div>

        {/* Back to Storefront */}
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-[#d4af37] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
