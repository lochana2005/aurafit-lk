"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ShieldCheck, Heart, Plus, ShoppingCart, Star } from "lucide-react";
import { Product } from "@/data/mockProducts";
import { formatLKR, getKokoTotal, getKokoInstallment } from "@/lib/pricing";
import { useCart } from "@/context/CartContext";
import { useWatchlist } from "@/context/WatchlistContext";
import StudioImage from "./StudioImage";
import BnplInstallmentBadges from "./product/BnplInstallmentBadges";

interface ProductCardProps {
  product: Product;
  viewMode?: "grid" | "list";
}

export default function ProductCard({ product, viewMode = "grid" }: ProductCardProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { isHydrated, isInWatchlist, toggleWatchlist } = useWatchlist();
  const [isAdded, setIsAdded] = useState(false);

  const isWishlisted = isHydrated && isInWatchlist(product.id);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsAdded(true);
    addToCart(product, 1);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWatchlist(product);
  };

  const formattedPrice = `Rs. ${product.price.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const formattedOriginalPrice = product.originalPrice
    ? `Rs. ${product.originalPrice.toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`
    : null;

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      : 0;

  // Prevent awkward line-breaks like "(5" / "lbs)" by binding number + unit with non-breaking space
  const displayName = product.name.replace(
    /(\d)\s+(lbs?|kg|g|ml|oz|caps|tabs)\b/gi,
    "$1\u00A0$2"
  );

  if (viewMode === "list") {
    return (
      <div className="group relative flex flex-col md:flex-row items-stretch md:items-center gap-5 bg-[#141418] rounded-2xl border border-white/10 hover:border-[#E2C275]/50 transition-all duration-300 p-4 sm:p-5 hover:shadow-[0_12px_36px_-6px_rgba(0,0,0,0.7),0_0_24px_-6px_rgba(226,194,117,0.15)]">
        {/* Left: Product Image */}
        <Link
          href={`/shop/${product.slug}`}
          className="relative block w-full md:w-44 lg:w-48 aspect-square shrink-0 rounded-xl bg-[#0D0D10] border border-white/6 overflow-hidden p-3"
        >
          <StudioImage
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 200px"
            objectFit="contain"
            fallbackLabel={product.name}
            className="transition-transform duration-300 group-hover:scale-105"
          />
          {product.badge && (
            <div className="absolute top-2.5 left-2.5 z-10">
              <span className="px-2 py-0.5 rounded text-[9px] font-black tracking-wider uppercase text-[#09090B] bg-gradient-to-r from-[#E5C76B] to-[#C9A227] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
                {product.badge}
              </span>
            </div>
          )}
          <div className="absolute bottom-2.5 left-2.5 z-10">
            <span className="text-[10px] font-mono font-medium text-zinc-400 bg-black/85 px-2 py-0.5 rounded border border-white/8">
              {product.weightOrServings}
            </span>
          </div>
        </Link>

        {/* Middle: Full Name, Specs & Flavors */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold tracking-wider text-zinc-400 font-sans">
                {product.brand} • {product.category}
              </span>
              <div
                title="100% Importer Verified"
                className="inline-flex items-center gap-1 text-[#E2C275] bg-[#E2C275]/10 border border-[#E2C275]/25 px-2 py-0.5 rounded-full text-[10px] font-bold"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#E2C275]" />
                <span>VERIFIED</span>
              </div>
            </div>

            <Link
              href={`/shop/${product.slug}`}
              className="block group-hover:text-[#E2C275] transition-colors"
            >
              <h3 className="text-lg sm:text-xl font-bold leading-snug text-white font-sans">
                {displayName}
              </h3>
            </Link>
          </div>

          {/* Specs & Flavors */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-300 font-sans">
            <span className="inline-flex items-center gap-1 text-[#E2C275] font-semibold">
              <Star className="w-3.5 h-3.5 fill-[#E2C275] text-[#E2C275]" />
              {product.rating.toFixed(1)}
              <span className="text-zinc-400 font-normal">({product.reviewsCount} reviews)</span>
            </span>
            <span className="text-zinc-600">•</span>
            <span>
              Goal: <strong className="text-zinc-200 font-semibold">{product.goal}</strong>
            </span>
            <span className="text-zinc-600">•</span>
            <span>
              Size: <strong className="text-zinc-200 font-semibold">{product.weightOrServings}</strong>
            </span>
          </div>

          {product.flavors && product.flavors.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-zinc-400 mr-1">Flavors:</span>
              {product.flavors.slice(0, 4).map((flavor) => (
                <span
                  key={flavor}
                  className="px-2 py-0.5 rounded-md bg-[#0D0D10] border border-white/10 text-xs text-zinc-300 font-sans"
                >
                  {flavor}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right: Dual Cash/KOKO Pricing & Actions */}
        <div className="w-full md:w-64 shrink-0 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-white/[0.08] md:pl-5 flex flex-col justify-center">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-white tracking-tight font-sans">
              {formattedPrice}
            </span>
            {formattedOriginalPrice && (
              <span className="text-xs text-zinc-400 line-through font-sans">
                {formattedOriginalPrice}
              </span>
            )}
          </div>

          <div className="text-xs text-zinc-300 mt-1.5 font-medium flex items-center gap-1.5 font-sans">
            <span className="text-[10px] font-bold text-[#A78BFA] bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 px-1.5 py-0.5 rounded font-sans">
              KOKO
            </span>
            <span className="text-zinc-200 font-sans">
              {formatLKR(getKokoTotal(product.price), false)}
            </span>
            <span className="text-zinc-500">·</span>
            <span className="text-zinc-300 font-sans">
              3 × {formatLKR(getKokoInstallment(product.price), false)}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer ${
                isAdded
                  ? "bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all duration-200"
                  : "btn-lironfit-dark"
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Added to Cart</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-no-glint
              onClick={handleWishlist}
              aria-label="Add to wishlist"
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                isWishlisted
                  ? "bg-[#E2C275]/15 border-[#E2C275]/50 text-[#E2C275]"
                  : "bg-[#1C1C21] border-white/12 text-zinc-300 hover:text-white hover:border-[#E2C275]/40"
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isWishlisted ? "fill-[#E2C275] text-[#E2C275]" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => router.push(`/shop/${product.slug}`)}
      className="group relative flex flex-col h-full bg-[#141418] rounded-2xl border border-white/10 hover:border-[#E2C275]/75 hover:-translate-y-1 overflow-hidden transition-transform duration-200 ease-out transform-gpu cursor-pointer [content-visibility:auto] [contain-intrinsic-size:1px_420px]"
    >
      {/* 1. Top Image Stage (Aligned Across Every Row) */}
      <div className="relative aspect-square w-full bg-[#141414] rounded-t-xl overflow-hidden">
        <Link
          href={`/shop/${product.slug}`}
          className="relative block w-full h-full p-4 cursor-pointer"
        >
          {/* Layer 1 (z-0): Warm Golden Radial Core Behind Tub */}
          <div
            aria-hidden="true"
            style={{
              background:
                "radial-gradient(circle at 50% 52%, rgba(226,194,117,0.45) 0%, rgba(226,194,117,0.16) 40%, transparent 72%)",
            }}
            className="pointer-events-none absolute inset-0 z-0 opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-110 transition-opacity duration-300 ease-out"
          />

          {/* Layer 2 (z-0): Radiating Sunburst Light Rays Behind Tub */}
          <div
            aria-hidden="true"
            style={{
              background:
                "repeating-conic-gradient(from 0deg at 50% 52%, rgba(226,194,117,0.26) 0deg 7deg, transparent 7deg 22deg)",
              maskImage:
                "radial-gradient(circle at 50% 52%, black 18%, transparent 68%)",
              WebkitMaskImage:
                "radial-gradient(circle at 50% 52%, black 18%, transparent 68%)",
            }}
            className="pointer-events-none absolute -inset-6 z-0 opacity-0 scale-75 rotate-0 group-hover:opacity-90 group-hover:scale-105 group-hover:rotate-12 transition-transform duration-500 ease-out"
          />

          {/* Layer 3 (z-10): Foreground Transparent Supplement Image */}
          <div className="relative z-10 w-full h-full">
            <StudioImage
              src={product.image}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
              objectFit="contain"
              fallbackLabel={product.name}
              className="p-3 transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-translate-y-1"
            />
          </div>

          {/* Bottom-Up Golden Vignette */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/80 via-transparent to-[#E2C275]/[0.05] opacity-60 group-hover:opacity-100 transition-opacity duration-300" />

          {/* GPU-Composited Champagne Gold Diagonal Light Sweep */}
          <div className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-[#E2C275]/18 to-transparent" />

          {/* Top-Left: Product Highlight Badge */}
          {product.badge && (
            <div className="absolute top-3 left-3 z-10">
              <span className="px-2.5 py-1 rounded text-[9px] font-black tracking-wider uppercase text-[#09090B] bg-gradient-to-r from-[#E5C76B] to-[#C9A227] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
                {product.badge}
              </span>
            </div>
          )}

          {/* Centered Hover Action Pill */}
          <div className="pointer-events-none absolute inset-x-0 bottom-12 z-10 flex justify-center opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-opacity duration-200">
            <span className="bg-[#0B0B0E]/95 border border-[#E2C275]/60 text-[#E2C275] text-[10px] font-bold tracking-[0.16em] uppercase px-3 py-1 rounded-full shadow-lg">
              VIEW SUPPLEMENT →
            </span>
          </div>

          {/* Bottom-Left: Serving / Weight Badge */}
          <div className="absolute bottom-3 left-3 z-10 max-w-[calc(100%-4rem)]">
            <span className="inline-block truncate max-w-full bg-[#09090B]/85 border border-white/10 text-zinc-300 text-[11px] font-medium px-2.5 py-1 rounded-md font-sans">
              {product.weightOrServings}
            </span>
          </div>
        </Link>

        {/* Top-Right: Wishlist Heart Button */}
        <button
          type="button"
          data-no-glint
          onClick={handleWishlist}
          aria-label="Add to wishlist"
          className={`absolute top-3 right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center border backdrop-blur-md transition-all cursor-pointer ${
            isWishlisted
              ? "bg-[#E2C275]/20 border-[#E2C275]/60 text-[#E2C275]"
              : "bg-[#09090B]/80 border-white/15 text-zinc-300 hover:border-[#E2C275] hover:text-[#E2C275]"
          }`}
        >
          <Heart
            className={`w-3.5 h-3.5 ${
              isWishlisted ? "fill-[#E2C275] text-[#E2C275]" : ""
            }`}
          />
        </button>

        {/* Bottom-Right: Floating Circular Quick Add Button */}
        <button
          type="button"
          onClick={handleAddToCart}
          aria-label="Quick add to cart"
          className={`absolute bottom-3 right-3 z-20 w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition cursor-pointer ${
            isAdded
              ? "bg-emerald-500 text-black scale-105"
              : "bg-amber-400 text-black hover:scale-105"
          }`}
        >
          {isAdded ? (
            <Check className="w-4 h-4 stroke-[3]" />
          ) : (
            <Plus className="w-4 h-4 stroke-[2.75]" />
          )}
        </button>
      </div>

      {/* 2. Minimalist Typography Block Below Image */}
      <div className="flex-1 flex flex-col p-3.5 sm:p-4 gap-2">
        {/* Clean 2-Line Product Title */}
        <Link href={`/shop/${product.slug}`} className="block cursor-pointer">
          <h3 className="text-sm sm:text-[15px] font-bold leading-[1.35] text-white line-clamp-2 group-hover:text-[#E2C275] transition-colors font-sans">
            {displayName}
          </h3>
        </Link>

        {/* Price + Original Price + % OFF Badge */}
        <div className="mt-auto pt-1 flex flex-wrap items-baseline gap-1.5">
          <span className="text-base sm:text-lg font-extrabold text-white tracking-tight font-sans">
            {formattedPrice}
          </span>
          {formattedOriginalPrice && (
            <span className="text-xs text-zinc-500 line-through font-sans">
              {formattedOriginalPrice}
            </span>
          )}
          {discountPercent > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-[#E2C275]/15 border border-[#E2C275]/35 text-[10px] font-extrabold text-[#E2C275] uppercase tracking-wider">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* KOKO & Mintpay 3-Installment Strip */}
        <BnplInstallmentBadges variant="card" price={product.price} />

        {/* Compact Single-Star Rating */}
        <div className="flex items-center gap-1 text-xs text-zinc-400 font-sans">
          <Star className="w-3.5 h-3.5 fill-[#E2C275] text-[#E2C275]" />
          <span className="font-semibold text-zinc-200">
            {product.rating.toFixed(1)}
          </span>
          <span>({product.reviewsCount})</span>
        </div>

        {/* Full-Width Add to Cart Button */}
        <div className="mt-auto pt-3">
          {product.inStock === false ? (
            <button
              type="button"
              disabled
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className="w-full h-10 rounded-xl bg-white/5 border border-white/10 text-zinc-500 text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 whitespace-nowrap cursor-not-allowed"
            >
              <span>OUT OF STOCK</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleAddToCart}
              className={`w-full h-10 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-200 cursor-pointer ${
                isAdded
                  ? "bg-emerald-500 border border-emerald-400 text-black shadow-[0_0_15px_rgba(16,185,129,0.35)]"
                  : "bg-[#E2C275]/10 hover:bg-gradient-to-r hover:from-[#F3DC9B] hover:via-[#E2C275] hover:to-[#B8943E] border border-[#E2C275]/40 hover:border-transparent text-[#E2C275] hover:text-black"
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>ADDED</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>ADD TO CART</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
