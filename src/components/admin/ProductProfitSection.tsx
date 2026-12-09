"use client";

import React, { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, Calculator } from "lucide-react";
import {
  ProductDiscountType,
  calculateProductPricing,
  formatLKR,
  getKokoTotal,
  getKokoInstallment,
} from "@/lib/pricing";

interface ProductProfitSectionProps {
  costPrice: number;
  regularPrice: number;
  discountType: ProductDiscountType;
  discountValue: number;
  onCostPriceChange: (val: number) => void;
  onRegularPriceChange: (val: number) => void;
  onDiscountTypeChange: (val: ProductDiscountType) => void;
  onDiscountValueChange: (val: number) => void;
}

function formatWithCommas(num: number, withDecimals = false): string {
  if (!num) return withDecimals ? "0.00" : "";
  if (withDecimals) {
    return num.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  const [intPart, decPart] = String(num).split(".");
  const formattedInt = Number(intPart || 0).toLocaleString("en-US");
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

function FormattedCurrencyInput({
  value,
  onChange,
  disabled = false,
  prefix = "Rs.",
  placeholder = "0.00",
}: {
  value: number;
  onChange: (val: number) => void;
  disabled?: boolean;
  prefix?: string;
  placeholder?: string;
}) {
  const [display, setDisplay] = useState<string>(() =>
    value > 0 ? formatWithCommas(value, true) : ""
  );
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDisplay(value > 0 ? formatWithCommas(value, true) : "");
    }
  }, [value, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/,/g, "").replace(/[^\d.]/g, "");
    if (!raw) {
      setDisplay("");
      onChange(0);
      return;
    }

    const parts = raw.split(".");
    let intPart = parts[0].replace(/^0+(?=\d)/, "");
    if (intPart === "") intPart = "0";
    const decPart = parts.length > 1 ? parts[1].slice(0, 2) : undefined;

    const numeric = Number(`${intPart}${decPart !== undefined ? `.${decPart}` : ""}`);
    const formattedInt = Number(intPart).toLocaleString("en-US");
    setDisplay(decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt);
    onChange(Number.isFinite(numeric) ? Math.max(0, numeric) : 0);
  };

  const handleBlur = () => {
    setFocused(false);
    setDisplay(value > 0 ? formatWithCommas(value, true) : "");
  };

  return (
    <div className="flex items-center w-full h-12 rounded-xl bg-[#09090B] border border-white/15 px-3.5 focus-within:border-[#E2C275] transition-colors">
      <span className="text-xs font-mono font-bold text-[#E2C275] shrink-0 mr-2.5">
        {prefix}
      </span>
      <input
        type="text"
        inputMode="decimal"
        disabled={disabled}
        value={display}
        onFocus={() => {
          setFocused(true);
          setDisplay(value > 0 ? formatWithCommas(value, false) : "");
        }}
        onBlur={handleBlur}
        onChange={handleChange}
        placeholder={placeholder}
        className="flex-1 min-w-0 h-full bg-transparent !border-0 !outline-none !ring-0 text-[15px] font-mono text-white placeholder:text-zinc-500 p-0 disabled:opacity-40"
      />
    </div>
  );
}

export default function ProductProfitSection({
  costPrice,
  regularPrice,
  discountType,
  discountValue,
  onCostPriceChange,
  onRegularPriceChange,
  onDiscountTypeChange,
  onDiscountValueChange,
}: ProductProfitSectionProps) {
  const metrics = calculateProductPricing(
    regularPrice,
    costPrice,
    discountType,
    discountValue
  );
  const isPositive = metrics.unitProfit >= 0;
  const kokoTotal = getKokoTotal(metrics.finalSellingPrice);
  const kokoInstallment = getKokoInstallment(metrics.finalSellingPrice);
  const mintpayInstallment = Math.round(metrics.finalSellingPrice / 3);

  return (
    <div className="space-y-4">
      {/* 1. 2-Column Price Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-zinc-200 mb-2 block">
            Buying / Landed Cost Price (LKR) *
          </label>
          <FormattedCurrencyInput
            value={costPrice}
            onChange={onCostPriceChange}
            placeholder="e.g. 20,000.00"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-zinc-200 mb-2 block">
            Regular Selling Price (LKR) *
          </label>
          <FormattedCurrencyInput
            value={regularPrice}
            onChange={onRegularPriceChange}
            placeholder="e.g. 32,500.00"
          />
        </div>
      </div>

      {/* 2. Discount & Live Profit Row */}
      <div className="p-4 rounded-xl bg-[#16161C] border border-white/10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
            Product Discount
          </label>
          {discountType !== "none" && metrics.finalSellingPrice > 0 && (
            <span className="text-xs font-mono text-[#E2C275]">
              Final Selling: {formatLKR(metrics.finalSellingPrice, true)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={discountType}
            onChange={(e) =>
              onDiscountTypeChange(e.target.value as ProductDiscountType)
            }
            className="h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none cursor-pointer"
          >
            <option value="none">None (No Discount)</option>
            <option value="percentage">Percentage (%)</option>
            <option value="fixed_lkr">Fixed Amount (LKR)</option>
          </select>

          <FormattedCurrencyInput
            value={discountType === "none" ? 0 : discountValue}
            disabled={discountType === "none"}
            prefix={discountType === "percentage" ? "%" : "Rs."}
            onChange={onDiscountValueChange}
            placeholder={discountType === "percentage" ? "10" : "2,500.00"}
          />
        </div>
      </div>

      {/* Live Unit Profit Preview */}
      <div className="p-4 rounded-xl bg-[#09090B] border border-white/10 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5 text-[#E2C275]" />
            Live Unit Profit Preview
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono inline-flex items-center gap-1 ${
              isPositive
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                : "bg-red-500/15 text-red-400 border border-red-500/30"
            }`}
          >
            {isPositive ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            {metrics.marginPercent}% Margin
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
          <div>
            <span className="text-zinc-500 block">Final Selling</span>
            <span className="font-mono font-bold text-white">
              {formatLKR(metrics.finalSellingPrice, false)}
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block">Unit Cost</span>
            <span className="font-mono font-bold text-zinc-300">
              {formatLKR(costPrice, false)}
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block">Net Profit / Unit</span>
            <span
              className={`font-mono font-bold ${
                isPositive ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {formatLKR(metrics.unitProfit, false)}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Side-by-Side Live BNPL Installment Preview (KOKO 3x & Mintpay 3x) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-[#14111D] border border-[#8B5CF6]/30 flex items-center justify-between gap-2">
          <div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-[#A78BFA]">
              KOKO 3x
            </span>
            <p className="text-xs font-mono text-zinc-300 mt-1.5">
              3 × {formatLKR(kokoInstallment, false)}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-zinc-400 block">Total (+9%)</span>
            <span className="text-xs font-mono font-bold text-white">
              {formatLKR(kokoTotal, false)}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#0E1716] border border-[#10B981]/30 flex items-center justify-between gap-2">
          <div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase bg-[#10B981]/20 border border-[#10B981]/40 text-emerald-300">
              Mintpay 3x
            </span>
            <p className="text-xs font-mono text-zinc-300 mt-1.5">
              3 × {formatLKR(mintpayInstallment, false)}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-emerald-400 block">0% Fee</span>
            <span className="text-xs font-mono font-bold text-white">
              {formatLKR(metrics.finalSellingPrice, false)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
