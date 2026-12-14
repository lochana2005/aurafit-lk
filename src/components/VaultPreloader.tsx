"use client";

import { useEffect, useState } from "react";

export default function VaultPreloader() {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("lironfit_vault_loaded") === "1") {
        document.documentElement.classList.add("vault-loaded");
        setHidden(true);
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const fadeTimer = setTimeout(() => {
      setFading(true);
      try {
        sessionStorage.setItem("lironfit_vault_loaded", "1");
      } catch {
        // Ignore storage errors
      }
    }, 750);

    const removeTimer = setTimeout(() => {
      document.documentElement.classList.add("vault-loaded");
      setHidden(true);
    }, 1150);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (hidden) return null;

  return (
    <div
      id="lironfit-preloader"
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] bg-[#09090B] flex flex-col items-center justify-center transition-opacity duration-400 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-5 px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/lironfit-logo.png"
          alt="LironFit LK — Nutrition & Supplements"
          className="h-14 sm:h-22 md:h-26 w-auto max-w-[78vw] object-contain mx-auto select-none"
        />

        <div className="w-48 h-[2px] bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#B8943E] via-[#E2C275] to-[#F3DC9B] animate-[auraPreloadBar_0.75s_ease-out_forwards]" />
        </div>
      </div>
    </div>
  );
}
