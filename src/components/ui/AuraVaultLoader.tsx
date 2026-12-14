"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface AuraVaultLoaderProps {
  mode?: "splash" | "fullscreen";
  label?: string;
}

export default function AuraVaultLoader({
  mode = "fullscreen",
  label = "INITIALIZING LIRONFIT VAULT...",
}: AuraVaultLoaderProps) {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (mode !== "splash") return;

    let cancelled = false;
    let removeTimer: ReturnType<typeof setTimeout> | undefined;

    const minDelay = new Promise<void>((resolve) => {
      setTimeout(resolve, 1800);
    });

    const pageLoaded = new Promise<void>((resolve) => {
      if (typeof document === "undefined" || document.readyState === "complete") {
        resolve();
        return;
      }
      const onLoad = () => {
        window.removeEventListener("load", onLoad);
        resolve();
      };
      window.addEventListener("load", onLoad, { once: true });
    });

    const maxCap = new Promise<void>((resolve) => {
      setTimeout(resolve, 3500);
    });

    Promise.race([Promise.all([minDelay, pageLoaded]), maxCap]).then(() => {
      if (cancelled) return;
      setFading(true);
      removeTimer = setTimeout(() => {
        if (cancelled) return;
        setHidden(true);
      }, 400);
    });

    return () => {
      cancelled = true;
      if (removeTimer) clearTimeout(removeTimer);
    };
  }, [mode]);

  if (mode === "splash") {
    if (hidden) return null;
    return (
      <div
        id="lironfit-preloader"
        aria-hidden="true"
        className={`fixed inset-0 z-[9999] w-screen h-dvh bg-[#09090B] flex items-center justify-center overflow-hidden select-none transition-opacity duration-400 ${
          fading ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <VaultCore label={label} />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[9998] w-screen h-dvh bg-[#09090B]/95 backdrop-blur-md flex items-center justify-center overflow-hidden p-6 select-none">
      <VaultCore label={label} />
    </div>
  );
}

function VaultCore({ label }: { label: string }) {
  return (
    <div className="relative flex flex-col items-center justify-center gap-6 px-6">
      {/* Radial Champagne Gold Ambient Aura */}
      <div className="pointer-events-none absolute -inset-12 rounded-full bg-[radial-gradient(circle,rgba(226,194,117,0.16)_0%,rgba(56,189,248,0.05)_45%,transparent_72%)] blur-xl" />

      <div className="relative w-32 h-32 flex items-center justify-center">
        {/* Outer Counter-Rotating Chronograph Ring */}
        <motion.svg
          viewBox="0 0 128 128"
          className="absolute inset-0 w-full h-full"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 9, ease: "linear" }}
        >
          <circle
            cx="64"
            cy="64"
            r="58"
            fill="none"
            stroke="#E2C275"
            strokeOpacity="0.35"
            strokeWidth="1.25"
            strokeDasharray="4 6"
          />
          <circle
            cx="64"
            cy="64"
            r="52"
            fill="none"
            stroke="#E2C275"
            strokeOpacity="0.8"
            strokeWidth="1.5"
            strokeDasharray="24 58"
            strokeLinecap="round"
          />
        </motion.svg>

        {/* Inner Counter-Rotating Precision Ring */}
        <motion.svg
          viewBox="0 0 128 128"
          className="absolute inset-0 w-full h-full"
          animate={{ rotate: -360 }}
          transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
        >
          <circle
            cx="64"
            cy="64"
            r="42"
            fill="none"
            stroke="#38BDF8"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="10 18"
          />
          {/* 4 Orbiting Gold Molecular Particles */}
          <circle cx="64" cy="10" r="2.2" fill="#E2C275" />
          <circle cx="118" cy="64" r="1.8" fill="#38BDF8" />
          <circle cx="64" cy="118" r="2.2" fill="#E2C275" />
          <circle cx="10" cy="64" r="1.8" fill="#E2C275" />
        </motion.svg>

        {/* Central Hexagonal Obsidian & Gold "AF" Vault Core */}
        <div className="relative w-16 h-16 flex items-center justify-center overflow-hidden">
          <svg
            viewBox="0 0 64 64"
            className="absolute inset-0 w-full h-full drop-shadow-[0_0_12px_rgba(226,194,117,0.25)]"
          >
            <polygon
              points="32,3 58,18 58,46 32,61 6,46 6,18"
              fill="#111115"
              stroke="#E2C275"
              strokeWidth="1.75"
            />
          </svg>

          <span className="relative z-10 font-heading text-xl font-extrabold tracking-widest text-[#E2C275]">
            LF
          </span>

          {/* Ice Cyan Laser Scanner Beam */}
          <motion.div
            aria-hidden="true"
            animate={{ y: [-24, 24, -24] }}
            transition={{ repeat: Infinity, duration: 2.1, ease: "easeInOut" }}
            className="absolute inset-x-2 h-[2px] z-20 bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent shadow-[0_0_10px_#38BDF8]"
          />
        </div>
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/lironfit-logo.png"
        alt="LironFit LK — Nutrition & Supplements"
        className="relative z-10 h-14 sm:h-22 md:h-26 w-auto max-w-[78vw] object-contain mx-auto drop-shadow-[0_0_16px_rgba(226,194,117,0.3)]"
      />

      {/* Barlow Condensed Status Readout */}
      <motion.p
        animate={{ opacity: [0.65, 1, 0.65] }}
        transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
        className="relative font-heading text-xs sm:text-sm font-bold uppercase tracking-[0.28em] text-[#E2C275]"
      >
        {label}
      </motion.p>
    </div>
  );
}
