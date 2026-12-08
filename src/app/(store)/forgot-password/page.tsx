"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from "lucide-react";

type RecoveryStep = 1 | 2 | 3;

const RESEND_COOLDOWN_SECONDS = 60;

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
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
          ? "A fresh 6-digit verification code has been sent to your inbox."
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

    // Handle multi-digit typing / autofill
    if (digitsOnly.length > 1) {
      const chars = digitsOnly.slice(0, 6).split("");
      setOtpDigits((prev) => {
        const next = [...prev];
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
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle Ambient Gold Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[480px] h-[280px] rounded-full bg-[#E2C275]/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-[#111115] border border-white/10 rounded-3xl p-7 sm:p-9 shadow-[0_24px_60px_rgba(0,0,0,0.6)] relative z-10 space-y-6">
        {/* Step Progress Indicator */}
        <div className="flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 rounded-full transition-all duration-300 ${
                step === s
                  ? "w-8 bg-[#E2C275]"
                  : step > s
                  ? "w-5 bg-[#E2C275]/50"
                  : "w-5 bg-white/10"
              }`}
            />
          ))}
        </div>

        {/* Step 1: Enter Email */}
        {step === 1 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2C275]/10 border border-[#E2C275]/30 text-[#E2C275] text-[11px] font-bold uppercase tracking-widest mb-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Account Recovery</span>
              </div>
              <h1 className="text-3xl font-black uppercase tracking-wide text-white font-heading">
                FORGOT PASSWORD
              </h1>
              <p className="text-xs text-zinc-400">
                Enter your registered email address and we&apos;ll send you a 6-digit security code.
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
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. athlete@aurafit.lk"
                  className="w-full bg-[#0E0E12] border border-white/12 focus:border-[#E2C275] rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={isSendingCode}
                className="w-full py-3.5 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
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

            <div className="text-center pt-1">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-[#E2C275] font-semibold transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </>
        )}

        {/* Step 2: 6-Digit OTP & New Password */}
        {step === 2 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2C275]/10 border border-[#E2C275]/30 text-[#E2C275] text-[11px] font-bold uppercase tracking-widest mb-1">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Enter 6-Digit OTP</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
                VERIFY &amp; RESET
              </h1>
              <p className="text-xs text-zinc-400">
                Code dispatched to{" "}
                <span className="text-white font-semibold">{email}</span>.{" "}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMessage(null);
                    setStep(1);
                  }}
                  className="text-[#E2C275] hover:underline font-semibold cursor-pointer"
                >
                  Change email
                </button>
              </p>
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
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E2C275] hover:underline disabled:text-zinc-500 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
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
                      className="h-12 w-full text-center font-mono text-lg font-bold text-[#E2C275] bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl focus:outline-none transition-colors"
                    />
                  ))}
                </div>
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#E2C275]" />
                  <span>New Password</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full bg-[#0E0E12] border border-white/12 focus:border-[#E2C275] rounded-xl pl-4 pr-11 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#E2C275]" />
                  <span>Confirm New Password</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full bg-[#0E0E12] border border-white/12 focus:border-[#E2C275] rounded-xl pl-4 pr-11 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isResetting}
                className="w-full py-3.5 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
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

        {/* Step 3: Success */}
        {step === 3 && (
          <div className="text-center space-y-5 py-3">
            <div className="w-16 h-16 rounded-2xl bg-[#E2C275]/15 border border-[#E2C275]/40 flex items-center justify-center mx-auto text-[#E2C275]">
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
                Your AuraFit.lk credentials have been securely updated in MySQL. You can now sign in with your new password.
              </p>
            </div>
            <Link
              href="/login"
              className="w-full py-3.5 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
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
