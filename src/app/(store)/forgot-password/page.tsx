"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Mail,
  Lock,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Check,
  AlertCircle,
} from "lucide-react";
import { PasswordInput } from "@/components/ui/PasswordInput";

type RecoveryStep = 1 | 2 | 3;

const RESEND_COOLDOWN_SECONDS = 60;

const STEP_ITEMS = [
  { step: 1 as const, label: "Email" },
  { step: 2 as const, label: "6-Digit OTP" },
  { step: 3 as const, label: "Reset" },
];

function maskEmailAddress(raw: string): string {
  const trimmed = raw.trim();
  const [local, domain] = trimmed.split("@");
  if (!local || !domain) return trimmed;
  if (local.length <= 2) return `${local[0] ?? ""}*@${domain}`;
  return `${local.slice(0, 2)}${"•".repeat(Math.min(4, local.length - 2))}@${domain}`;
}

function getPasswordStrength(password: string): {
  bars: 0 | 1 | 2 | 3;
  label: string;
  barClass: string;
  textClass: string;
} {
  if (!password) {
    return {
      bars: 0,
      label: "Enter at least 6 characters",
      barClass: "bg-white/10",
      textClass: "text-zinc-500",
    };
  }

  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8 && (/[A-Z]/.test(password) || /\d/.test(password))) {
    score += 1;
  }
  if (
    password.length >= 10 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    (/\d/.test(password) || /[^A-Za-z0-9]/.test(password))
  ) {
    score += 1;
  }

  if (score <= 1) {
    return {
      bars: 1,
      label: password.length < 6 ? "Too short (min 6 chars)" : "Fair strength",
      barClass: "bg-amber-400",
      textClass: "text-amber-400",
    };
  }
  if (score === 2) {
    return {
      bars: 2,
      label: "Good strength",
      barClass: "bg-[#E2C275]",
      textClass: "text-[#E2C275]",
    };
  }
  return {
    bars: 3,
    label: "Vault-grade strength",
    barClass: "bg-emerald-400",
    textClass: "text-emerald-400",
  };
}

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<RecoveryStep>(1);
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step === 2) {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  const strength = useMemo(
    () => getPasswordStrength(newPassword),
    [newPassword]
  );

  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  const dispatchOtp = async (targetEmail: string, isResend = false) => {
    setError(null);
    setInfoMessage(null);
    setIsSendingCode(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to send verification code.");
        return false;
      }

      setCooldown(RESEND_COOLDOWN_SECONDS);
      setInfoMessage(
        isResend
          ? "A fresh 6-digit verification code has been dispatched."
          : data.message ||
              "If your account is active, a 6-digit code has been sent to your email."
      );
      return true;
    } catch {
      setError("Network error while requesting verification code.");
      return false;
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    const ok = await dispatchOtp(email, false);
    if (ok) {
      setOtpDigits(["", "", "", "", "", ""]);
      setStep(2);
    }
  };

  const handleResendCode = async () => {
    if (cooldown > 0 || isSendingCode) return;
    const ok = await dispatchOtp(email, true);
    if (ok) {
      setOtpDigits(["", "", "", "", "", ""]);
      otpRefs.current[0]?.focus();
    }
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, "");
    if (!digitsOnly) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (digitsOnly.length > 1) {
      const chars = digitsOnly.slice(0, 6).split("");
      setOtpDigits(() => {
        const next = ["", "", "", "", "", ""];
        for (let i = 0; i < 6; i++) {
          next[i] = chars[i] ?? "";
        }
        return next;
      });
      const focusIdx = Math.min(5, chars.length - 1);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digitsOnly;
      return next;
    });

    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      if (!otpDigits[index] && index > 0) {
        otpRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    e.preventDefault();
    const chars = pasted.slice(0, 6).split("");
    setOtpDigits(() => {
      const next = ["", "", "", "", "", ""];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      return next;
    });
    const focusIdx = Math.min(5, Math.max(0, chars.length - 1));
    otpRefs.current[focusIdx]?.focus();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const code = otpDigits.join("");
    if (code.length !== 6) {
      setError("Please enter the full 6-digit verification code.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Please verify both fields.");
      return;
    }

    setIsResetting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          code,
          newPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to verify code or update password.");
        return;
      }

      setStep(3);
    } catch {
      setError("Network error while resetting your password.");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-[84vh] bg-[#09090B] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Radial Champagne Gold Security Vault Aura */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(226,194,117,0.12),transparent_60%)]" />
      <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 w-[520px] h-[300px] rounded-full bg-[#E2C275]/10 blur-[110px]" />

      <div className="w-full max-w-md bg-[#111115] border border-white/10 rounded-3xl p-7 sm:p-9 shadow-[0_28px_72px_rgba(0,0,0,0.75)] relative z-10 overflow-hidden space-y-6">
        {/* Top Brushed Champagne Gold Accent Line */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#E2C275] to-transparent" />

        {/* 3-Step Horizontal Visual Progress Header */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {STEP_ITEMS.map((item, idx) => {
            const isCompleted = step > item.step || (step === 3 && item.step === 3);
            const isActive = step === item.step && step !== 3;
            return (
              <React.Fragment key={item.step}>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all ${
                      isCompleted
                        ? "bg-[#E2C275] text-black shadow-[0_0_12px_rgba(226,194,117,0.35)]"
                        : isActive
                        ? "bg-[#E2C275]/15 text-[#E2C275] border border-[#E2C275] ring-2 ring-[#E2C275]/20"
                        : "bg-[#09090B] text-zinc-500 border border-white/10"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    ) : (
                      item.step
                    )}
                  </span>
                  <span
                    className={`text-[11px] font-semibold tracking-wide ${
                      isCompleted || isActive ? "text-white" : "text-zinc-500"
                    }`}
                  >
                    {item.step}. {item.label}
                  </span>
                </div>
                {idx < STEP_ITEMS.length - 1 && (
                  <div
                    className={`flex-1 h-[1px] transition-colors ${
                      step > item.step ? "bg-[#E2C275]/60" : "bg-white/10"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* STEP 1: EMAIL INPUT */}
        {step === 1 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2C275]/10 border border-[#E2C275]/30 text-[#E2C275] text-[10px] font-bold uppercase tracking-widest">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>AuraFit Vault Security</span>
              </div>
              <h1 className="text-3xl font-black uppercase tracking-wide text-white font-heading">
                FORGOT PASSWORD
              </h1>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-xs mx-auto">
                Enter your registered account email to receive a 6-digit security verification code.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-medium text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleRequestCode} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#E2C275]" />
                  <span>Registered Email</span>
                </label>
                <div className="relative flex items-center w-full">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. athlete@aurafit.lk"
                    className="w-full bg-[#0E0E12] border border-white/12 focus:border-[#E2C275] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSendingCode}
                className="w-full py-3.5 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer shadow-[0_8px_24px_rgba(226,194,117,0.2)]"
              >
                {isSendingCode ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Send 6-Digit Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center pt-1 border-t border-white/[0.06]">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 pt-3 text-xs text-zinc-400 hover:text-[#E2C275] font-semibold transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </>
        )}

        {/* STEP 2: 6-DIGIT OTP + PASSWORD RESET */}
        {step === 2 && (
          <>
            <div className="text-center space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2C275]/10 border border-[#E2C275]/30 text-[#E2C275] text-[10px] font-bold uppercase tracking-widest">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Security Verification</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
                VERIFY &amp; RESET
              </h1>

              {/* Target Email Status Pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#09090B] border border-white/10 text-xs text-zinc-300 max-w-full">
                <Mail className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />
                <span className="truncate font-mono text-[11px]">
                  {maskEmailAddress(email)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMessage(null);
                    setStep(1);
                  }}
                  className="text-[11px] font-semibold text-[#E2C275] hover:underline shrink-0 cursor-pointer"
                >
                  Change
                </button>
              </div>
            </div>

            {infoMessage && !error && (
              <div className="p-3 rounded-xl bg-[#E2C275]/10 border border-[#E2C275]/30 text-xs text-[#E2C275] text-center">
                {infoMessage}
              </div>
            )}

            {error && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-medium text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4">
              {/* 6 Individual OTP Boxes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-300">
                    6-Digit Verification Code
                  </label>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={cooldown > 0 || isSendingCode}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#09090B] border border-white/10 text-[11px] font-semibold text-[#E2C275] hover:border-[#E2C275]/40 disabled:text-zinc-500 disabled:border-white/5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${
                        isSendingCode ? "animate-spin" : ""
                      }`}
                    />
                    <span>
                      {cooldown > 0
                        ? `Resend in ${cooldown}s`
                        : "Resend Code"}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onPaste={handleOtpPaste}
                      aria-label={`Verification digit ${index + 1}`}
                      className="h-12 sm:h-14 w-full rounded-xl bg-[#09090B] border border-white/15 text-xl font-bold font-mono text-center text-[#E2C275] focus:border-[#E2C275] focus:ring-2 focus:ring-[#E2C275]/20 focus:outline-none transition-all"
                    />
                  ))}
                </div>
              </div>

              {/* New Password + 3-Bar Strength Meter */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#E2C275]" />
                  <span>New Password</span>
                </label>
                <PasswordInput
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  leftIcon={<Lock className="w-4 h-4" />}
                />
                <div className="space-y-1">
                  <div className="grid grid-cols-3 gap-1.5">
                    {[1, 2, 3].map((bar) => (
                      <div
                        key={bar}
                        className={`h-1 rounded-full transition-colors ${
                          strength.bars >= bar
                            ? strength.barClass
                            : "bg-white/10"
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-[11px] font-medium ${strength.textClass}`}>
                    {strength.label}
                  </p>
                </div>
              </div>

              {/* Confirm Password + Live Match Feedback */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#E2C275]" />
                  <span>Confirm New Password</span>
                </label>
                <PasswordInput
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  leftIcon={<Lock className="w-4 h-4" />}
                  className={`bg-[#0E0E12] py-3 ${
                    passwordsMismatch
                      ? "border-red-500/70 focus:border-red-500"
                      : passwordsMatch
                      ? "border-emerald-500/60 focus:border-emerald-400"
                      : "border-white/12 focus:border-[#E2C275]"
                  }`}
                />
                {passwordsMatch && (
                  <p className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Passwords match</span>
                  </p>
                )}
                {passwordsMismatch && (
                  <p className="inline-flex items-center gap-1 text-[11px] text-red-400 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Passwords do not match</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isResetting}
                className="w-full py-3.5 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer shadow-[0_8px_24px_rgba(226,194,117,0.2)]"
              >
                {isResetting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Verify &amp; Update Password</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </>
        )}

        {/* STEP 3: VAULT SUCCESS */}
        {step === 3 && (
          <div className="text-center space-y-5 py-3">
            <div className="w-16 h-16 rounded-2xl bg-[#E2C275]/15 border border-[#E2C275]/45 shadow-[0_0_24px_rgba(226,194,117,0.2)] flex items-center justify-center mx-auto text-[#E2C275]">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#E2C275]">
                SECURITY VERIFIED
              </div>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
                PASSWORD UPDATED
              </h1>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-xs mx-auto">
                Your AuraFit.lk credentials have been securely updated. You can now sign in to your vault account.
              </p>
            </div>
            <Link
              href="/login"
              className="w-full py-3.5 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-[0_8px_24px_rgba(226,194,117,0.2)]"
            >
              <span>Back to Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
