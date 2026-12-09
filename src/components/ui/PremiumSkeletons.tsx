"use client";

import React from "react";

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col bg-[#141418] rounded-2xl border border-white/10 overflow-hidden">
      {/* 1. Top Image Stage (1:1 aspect-square matching ProductCard) */}
      <div className="relative aspect-square w-full bg-[#15151B] border-b border-white/[0.06] aura-emerald-skeleton">
        <div className="absolute top-3 left-3 h-5 w-16 rounded bg-[#E2C275]/15 border border-[#E2C275]/25 animate-pulse" />
        <div className="absolute top-3 right-3 h-5 w-20 rounded-full bg-[#E2C275]/15 border border-[#E2C275]/30 animate-pulse" />
        <div className="absolute bottom-3 left-3 h-6 w-24 rounded-md bg-white/[0.05] border border-white/10 animate-pulse" />
      </div>

      {/* 2. Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2.5">
          {/* Brand • Category */}
          <div className="h-3.5 w-32 rounded aura-emerald-skeleton animate-pulse" />

          {/* 2-Line Product Title */}
          <div className="space-y-1.5">
            <div className="h-4 w-full rounded aura-emerald-skeleton animate-pulse" />
            <div className="h-4 w-3/4 rounded aura-emerald-skeleton animate-pulse" />
          </div>

          {/* Cash + Strikethrough Price Row */}
          <div className="flex items-center gap-2 pt-1">
            <div className="h-6 w-28 rounded aura-emerald-skeleton animate-pulse" />
            <div className="h-4 w-20 rounded aura-emerald-skeleton animate-pulse" />
          </div>

          {/* KOKO Installment Pill Row */}
          <div className="h-6 w-44 rounded-lg aura-emerald-skeleton animate-pulse" />
        </div>

        {/* Full-Width ADD TO CART Button */}
        <div className="h-10 w-full rounded-xl aura-emerald-skeleton animate-pulse mt-1" />
      </div>
    </div>
  );
}

export function CategoryHaloSkeleton() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="w-28 h-28 rounded-full aura-emerald-skeleton relative flex items-center justify-center">
        <div className="w-14 h-14 rounded-full border border-emerald-500/20" />
      </div>
      <div className="h-3.5 w-20 rounded-full aura-emerald-skeleton" />
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Left: Gallery Frame + Thumbnail Row */}
        <div className="space-y-4">
          <div className="aspect-square w-full rounded-3xl aura-emerald-skeleton" />
          <div className="grid grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="aspect-square rounded-xl aura-emerald-skeleton"
              />
            ))}
          </div>
        </div>

        {/* Right: Title, Price, Flavor Pills, Add-to-Cart */}
        <div className="space-y-6 pt-2">
          <div className="h-5 w-32 rounded-full aura-emerald-skeleton" />
          <div className="space-y-2.5">
            <div className="h-8 w-5/6 rounded-lg aura-emerald-skeleton" />
            <div className="h-8 w-2/3 rounded-lg aura-emerald-skeleton" />
          </div>
          <div className="h-9 w-44 rounded-lg aura-emerald-skeleton" />
          <div className="space-y-2 pt-2">
            <div className="h-3.5 w-24 rounded-full aura-emerald-skeleton" />
            <div className="flex flex-wrap gap-2.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-10 w-28 rounded-xl aura-emerald-skeleton"
                />
              ))}
            </div>
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-4 w-full rounded-md aura-emerald-skeleton" />
            <div className="h-4 w-5/6 rounded-md aura-emerald-skeleton" />
            <div className="h-4 w-4/6 rounded-md aura-emerald-skeleton" />
          </div>
          <div className="h-12 w-full rounded-xl aura-emerald-skeleton pt-2" />
        </div>
      </div>
    </div>
  );
}

export function DealCardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Featured Flash Offer Banner Skeleton */}
      <div className="rounded-2xl bg-[#111115] border border-white/10 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1">
          <div className="h-4 w-32 rounded-full aura-emerald-skeleton animate-pulse" />
          <div className="h-7 w-72 max-w-full rounded-lg aura-emerald-skeleton animate-pulse" />
          <div className="h-4 w-96 max-w-full rounded-md aura-emerald-skeleton animate-pulse" />
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="h-11 w-28 rounded-xl aura-emerald-skeleton animate-pulse" />
          <div className="h-11 w-32 rounded-xl aura-emerald-skeleton animate-pulse" />
        </div>
      </div>

      {/* 2-Column Combo Deal Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="rounded-2xl bg-[#111115] border border-white/10 p-5 flex flex-col sm:flex-row gap-4"
          >
            <div className="w-full sm:w-36 aspect-square rounded-xl aura-emerald-skeleton shrink-0" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-24 rounded-full aura-emerald-skeleton animate-pulse" />
              <div className="h-6 w-3/4 rounded-lg aura-emerald-skeleton animate-pulse" />
              <div className="h-4 w-full rounded-md aura-emerald-skeleton animate-pulse" />
              <div className="flex items-center justify-between pt-2">
                <div className="h-6 w-28 rounded-md aura-emerald-skeleton animate-pulse" />
                <div className="h-10 w-32 rounded-xl aura-emerald-skeleton animate-pulse" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VaultListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl bg-[#141418] border border-white/8 p-4 sm:p-5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-11 h-11 rounded-xl aura-emerald-skeleton shrink-0" />
            <div className="space-y-2 flex-1 max-w-md">
              <div className="h-4 w-2/3 rounded-md aura-emerald-skeleton" />
              <div className="h-3 w-1/2 rounded-md aura-emerald-skeleton" />
            </div>
          </div>
          <div className="h-8 w-24 rounded-xl aura-emerald-skeleton shrink-0" />
        </div>
      ))}
    </div>
  );
}
