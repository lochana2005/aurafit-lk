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
  imgClassName,
}: {
  src: string;
  alt: string;
  fallbackText: string;
  fallbackClassName: string;
  imgClassName: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`text-[10px] font-black tracking-wider uppercase leading-none shrink-0 ${fallbackClassName}`}
      >
        {fallbackText}
      </span>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={imgClassName}
    />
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
  const lowestInstallment = Math.min(kokoInstallment, mintpayInstallment);

  if (variant === "detail") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* KOKO 3x */}
        <div className="rounded-xl bg-[#111115] border border-white/10 p-4 flex items-center justify-between gap-4">
          <BrandLogo
            src="/images/payments/koko.png"
            alt="KOKO"
            fallbackText="KOKO"
            fallbackClassName="text-[#A78BFA]"
            imgClassName="h-7 sm:h-8 w-auto max-w-[105px] object-contain shrink-0 brightness-110 drop-shadow-[0_1px_8px_rgba(255,255,255,0.16)]"
          />
          <div className="text-right min-w-0">
            <p className="text-xs font-bold text-white whitespace-nowrap">
              3 × {formatLKR(kokoInstallment, false)}
            </p>
            <p className="text-[11px] font-mono text-zinc-400 whitespace-nowrap">
              Total {formatLKR(kokoTotal, false)}
            </p>
          </div>
        </div>

        {/* Mintpay 3x */}
        <div className="rounded-xl bg-[#111115] border border-white/10 p-4 flex items-center justify-between gap-4">
          <span className="inline-flex items-center bg-white px-1.5 py-0.5 rounded shrink-0">
            <BrandLogo
              src="/images/payments/mintpay.png"
              alt="Mintpay"
              fallbackText="MINTPAY"
              fallbackClassName="text-emerald-600"
              imgClassName="h-6 sm:h-7 w-auto max-w-[100px] object-contain shrink-0"
            />
          </span>
          <div className="text-right min-w-0">
            <p className="text-xs font-bold text-white whitespace-nowrap">
              3 × {formatLKR(mintpayInstallment, false)}
            </p>
            <p className="text-[11px] font-semibold text-emerald-400 whitespace-nowrap">
              0% Fee
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 pt-1.5 pb-0.5 text-[11px] text-zinc-400">
      <span className="truncate">
        or 3 ×{" "}
        <span className="font-semibold text-zinc-200">
          Rs. {lowestInstallment.toLocaleString("en-LK")}
        </span>
      </span>
      <div className="flex items-center gap-2 shrink-0">
        <BrandLogo
          src="/images/payments/koko.png"
          alt="KOKO"
          fallbackText="KOKO"
          fallbackClassName="text-[#A78BFA]"
          imgClassName="h-4 w-auto max-w-[56px] object-contain brightness-110 drop-shadow-[0_1px_6px_rgba(255,255,255,0.14)]"
        />
        <span className="inline-flex items-center bg-white px-1.5 py-0.5 rounded shrink-0">
          <BrandLogo
            src="/images/payments/mintpay.png"
            alt="Mintpay"
            fallbackText="MINTPAY"
            fallbackClassName="text-emerald-600"
            imgClassName="h-3.5 w-auto max-w-[54px] object-contain"
          />
        </span>
      </div>
    </div>
  );
}
