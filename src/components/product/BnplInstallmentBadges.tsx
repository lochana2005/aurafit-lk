"use client";

import React, { useState } from "react";
import { formatLKR, getKokoInstallment, getKokoTotal } from "@/lib/pricing";

interface BnplInstallmentBadgesProps {
  price: number;
  variant?: "card" | "detail";
}

function BrandLogo({
  src,
  alt,
  fallbackText,
  fallbackClassName,
}: {
  src: string;
  alt: string;
  fallbackText: string;
  fallbackClassName: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="bg-white px-2.5 py-1 rounded-md flex items-center justify-center shrink-0">
      {failed ? (
        <span
          className={`text-[10px] font-black tracking-wider uppercase leading-none ${fallbackClassName}`}
        >
          {fallbackText}
        </span>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-3.5 w-auto object-contain"
        />
      )}
    </span>
  );
}

export default function BnplInstallmentBadges({
  price,
  variant = "card",
}: BnplInstallmentBadgesProps) {
  if (!price || price <= 0) return null;

  const kokoTotal = getKokoTotal(price);
  const kokoInstallment = getKokoInstallment(price);
  const mintpayInstallment = Math.round(price / 3);

  if (variant === "detail") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* KOKO 3x */}
        <div className="rounded-xl bg-[#111115] border border-white/10 p-3.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              src="/images/payments/koko.png"
              alt="KOKO"
              fallbackText="KOKO"
              fallbackClassName="text-[#6D28D9]"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                3 × {formatLKR(kokoInstallment, false)}
              </p>
              <p className="text-[11px] font-mono text-zinc-400">
                Total {formatLKR(kokoTotal, false)}
              </p>
            </div>
          </div>
        </div>

        {/* Mintpay 3x */}
        <div className="rounded-xl bg-[#111115] border border-white/10 p-3.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              src="/images/payments/mintpay.png"
              alt="Mintpay"
              fallbackText="MINTPAY"
              fallbackClassName="text-[#059669]"
            />
            <p className="text-xs font-semibold text-white truncate">
              3 × {formatLKR(mintpayInstallment, false)}
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 shrink-0">
            0% Fee
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-2 grid grid-cols-2 gap-1.5">
      <div className="bg-[#141418] border border-white/[0.08] rounded-lg px-2 py-1.5 flex items-center gap-1.5 min-w-0">
        <BrandLogo
          src="/images/payments/koko.png"
          alt="KOKO"
          fallbackText="KOKO"
          fallbackClassName="text-[#6D28D9]"
        />
        <span className="text-[11px] font-medium text-zinc-200 truncate">
          3× {formatLKR(kokoInstallment, false)}
        </span>
      </div>

      <div className="bg-[#141418] border border-white/[0.08] rounded-lg px-2 py-1.5 flex items-center gap-1.5 min-w-0">
        <BrandLogo
          src="/images/payments/mintpay.png"
          alt="Mintpay"
          fallbackText="MINTPAY"
          fallbackClassName="text-[#059669]"
        />
        <span className="text-[11px] font-medium text-zinc-200 truncate">
          3× {formatLKR(mintpayInstallment, false)}
        </span>
      </div>
    </div>
  );
}
