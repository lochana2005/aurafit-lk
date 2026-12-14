"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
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

type WizardStep = 1 | 2 | 3 | "success";

const RESEND_COOLDOWN_SECONDS = 60;

const STEP_ITEMS = [
  { step: 1 as const, label: "Email" },
  { step: 2 as const, label: "Verify OTP" },
  { step: 3 as const, label: "New Password" },
];

function getPasswordStrength(password: string): {
  bars: 0 | 1 | 2 | 3 | 4;
  label: string;
  barClass: string;
  textClass: string;
} {
  if (!password) {
    return {
      bars: 0,
      label: "Minimum 6 characters",
      barClass: "bg-white/10",
      textClass: "text-zinc-500",
    };
  }

  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (
    /\d/.test(password) &&
    (/[^A-Za-z0-9]/.test(password) || password.length >= 10)
  ) {
    score += 1;
  }

  if (score <= 1) {
    return {
      bars: 1,
      label: password.length < 6 ? "Too short" : "Weak",
      barClass: "bg-red-400",
      textClass: "text-red-400",
    };
  }
  if (score === 2) {
    return {
      bars: 2,
      label: "Fair",
      barClass: "bg-amber-400",
      textClass: "text-amber-400",
    };
  }
  if (score === 3) {
    return {
      bars: 3,
      label: "Good",
      barClass: "bg-[#E2C275]",
      textClass: "text-[#E2C275]",
    };
  }
  return {
    bars: 4,
    label: "Strong",
    barClass: "bg-emerald-400",
    textClass: "text-emerald-400",
  };
}

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<WizardStep>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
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
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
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

  const goToStep = (next: WizardStep, dir: 1 | -1) => {
    setDirection(dir);
    setStep(next);
  };

  const dispatchOtp = async (targetEmail: string, isResend = false) => {
    setError(null);
    setInfoMessage(null);
    setIsSendingCode(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail.trim().toLowerCase() }),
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
              "A 6-digit verification code has been sent to your email."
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
    const cleaned = email.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError("Please enter a valid email address.");
      return;
    }

    const ok = await dispatchOtp(cleaned, false);
    if (ok) {
      setOtpDigits(["", "", "", "", "", ""]);
      goToStep(2, 1);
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

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const code = otpDigits.join("");
    if (code.length !== 6) {
      setError("Please enter the full 6-digit verification code.");
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid or expired verification code.");
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      goToStep(3, 1);
    } catch {
      setError("Network error while verifying code.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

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
          email: email.trim().toLowerCase(),
          code: otpDigits.join(""),
          newPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to update password.");
        return;
      }

      goToStep("success", 1);
    } catch {
      setError("Network error while resetting your password.");
    } finally {
      setIsResetting(false);
    }
  };

  const currentStepNumber = step === "success" ? 4 : step;

  return (
    <main className="w-full min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12 bg-[#09090B] relative overflow-hidden">
      {/* Subtle Champagne Gold Radial Atmosphere */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(226,194,117,0.1),transparent_60%)]" />

      <div className="w-full max-w-[540px] mx-auto rounded-2xl bg-[#111115] border border-white/10 p-8 sm:p-10 shadow-2xl relative z-10 overflow-hidden space-y-7">
        {/* Top Brushed Champagne Gold Accent */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#E2C275] to-transparent" />

        {/* Clean 3-Step Horizontal Stepper */}
        <div className="flex items-center justify-between gap-3 pt-1">
          {STEP_ITEMS.map((item, idx) => {
            const isCompleted = currentStepNumber > item.step;
            const isActive = currentStepNumber === item.step;
            return (
              <React.Fragment key={item.step}>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      isCompleted
                        ? "bg-[#E2C275] text-black"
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
                    className={`text-xs font-semibold tracking-wide ${
                      isCompleted || isActive ? "text-white" : "text-zinc-500"
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                {idx < STEP_ITEMS.length - 1 && (
                  <div
                    className={`flex-1 h-[1px] transition-colors ${
                      currentStepNumber > item.step
                        ? "bg-[#E2C275]/60"
                        : "bg-white/10"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Side-Sliding Step Panels */}
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -50 }}
            transition={{ duration: 0.28, ease: "easeInOut" }}
            className="space-y-6"
          >
            {/* STEP 1 â€” ENTER EMAIL */}
            {step === 1 && (
              <>
                <div className="text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#E2C275]/10 border border-[#E2C275]/30 flex items-center justify-center mx-auto text-[#E2C275]">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
                    RESET PASSWORD
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-sm mx-auto">
                    Enter your registered account email and we&apos;ll send a 6-digit verification code.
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
                    <div className="flex items-center w-full h-12 rounded-xl bg-[#09090B] border border-white/15 px-3.5 focus-within:border-[#E2C275] focus-within:ring-2 focus-within:ring-[#E2C275]/15 transition-all">
                      <Mail className="w-4 h-4 text-zinc-500 shrink-0 mr-3" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="athlete@lironfit.lk"
                        className="flex-1 min-w-0 h-full bg-transparent !border-0 !outline-none !ring-0 !shadow-none text-sm text-white placeholder:text-zinc-500 p-0"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingCode}
                    className="w-full h-12 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isSendingCode ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>SEND 6-DIGIT CODE</span>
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

            {/* STEP 2 â€” VERIFY 6-DIGIT CODE ONLY */}
            {step === 2 && (
              <>
                <div className="text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#E2C275]/10 border border-[#E2C275]/30 flex items-center justify-center mx-auto text-[#E2C275]">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
                    ENTER 6-DIGIT CODE
                  </h1>
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#09090B] border border-white/10 text-xs text-zinc-300 max-w-full">
                    <Mail className="w-3.5 h-3.5 text-[#E2C275] shrink-0" />
                    <span className="truncate font-mono text-xs">{email}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setInfoMessage(null);
                        goToStep(1, -1);
                      }}
                      className="text-xs font-semibold text-[#E2C275] hover:underline shrink-0 cursor-pointer"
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

                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div className="flex items-center justify-center gap-2.5">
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
                        className="w-12 sm:w-13 h-14 rounded-xl bg-[#09090B] border border-white/15 text-center text-2xl font-bold font-mono text-[#E2C275] focus:border-[#E2C275] focus:outline-none transition-colors"
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifyingOtp}
                    className="w-full h-12 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isVerifyingOtp ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>VERIFY CODE</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center pt-1">
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={cooldown > 0 || isSendingCode}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E2C275] hover:underline disabled:text-zinc-500 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          isSendingCode ? "animate-spin" : ""
                        }`}
                      />
                      <span>
                        {cooldown > 0
                          ? `Resend code in ${cooldown}s`
                          : "Resend code"}
                      </span>
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* STEP 3 â€” SET NEW PASSWORD */}
            {step === 3 && (
              <>
                <div className="text-center space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold uppercase tracking-wider">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Code Verified</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
                    SET NEW PASSWORD
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-400">
                    Choose a strong password for{" "}
                    <span className="text-white font-medium">{email}</span>.
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 font-medium text-center">
                    {error}
                  </div>
                )}

                <form onSubmit={handleResetPassword} className="space-y-4">
                  {/* New Password + 4-Bar Strength Indicator */}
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
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((bar) => (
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
                      className={
                        passwordsMismatch
                          ? "border-red-500/70 focus-within:border-red-500"
                          : passwordsMatch
                          ? "border-emerald-500/60 focus-within:border-emerald-400"
                          : ""
                      }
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
                    className="w-full h-12 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isResetting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>SAVE NEW PASSWORD</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}

            {/* SUCCESS CONFIRMATION */}
            {step === "success" && (
              <div className="text-center space-y-5 py-2">
                <div className="w-14 h-14 rounded-2xl bg-[#E2C275]/15 border border-[#E2C275]/40 flex items-center justify-center mx-auto text-[#E2C275]">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-[#E2C275]">
                    SECURITY VERIFIED
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
                    PASSWORD UPDATED
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-xs mx-auto">
                    Your LironFit.lk password has been updated. You can now sign in with your new credentials.
                  </p>
                </div>
                <Link
                  href="/login"
                  className="w-full h-12 rounded-xl bg-[#E2C275] hover:bg-[#d3b260] text-black text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                >
                  <span>SIGN IN NOW</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}
