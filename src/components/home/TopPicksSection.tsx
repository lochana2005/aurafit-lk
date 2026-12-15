"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import ProductCard from "@/components/ProductCard";
import { ProductCardSkeleton } from "@/components/ui/PremiumSkeletons";
import { MOCK_PRODUCTS, Product, ProductCategory, FitnessGoal } from "@/data/mockProducts";

const BASE_FILTER_TABS: string[] = ["ALL","WHEY PROTEIN","CREATINE","PRE WORKOUT","MASS GAINER"];

// Map API product â†’ storefront Product shape
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function apiToProduct(p: any): Product {
  return {
    id:            p.id,
    slug:          p.slug,
    name:          p.name,
    brand:         p.brand?.name ?? p.brand ?? "",
    category:      (p.category?.name ?? p.category ?? "") as ProductCategory,
    goal:          (p.trainingGoal ?? "Muscle Gain") as FitnessGoal,
    price:         p.cashPrice ?? p.price ?? 0,
    originalPrice: p.originalPrice ?? undefined,
    weight:          p.weight ?? "",
    weightOrServings: p.weight
      ? `${p.weight}${p.servings ? ` (${p.servings} Servings)` : ""}`
      : "",
    flavors:       Array.isArray(p.flavors) ? p.flavors : [],
    inStock:       p.stock > 0,
    verifiedBatch: true,
    rating:        4.9,
    reviewsCount:  18,
    badge:         p.highlightTag ?? undefined,
    image:         p.coverImage ?? "/images/products/gold-standard-isolate.png",
  };
}

export default function TopPicksSection() {
  const [products,         setProducts]         = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [loaded,           setLoaded]           = useState(false);

  // Fetch live products from MySQL API
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch("/api/products");
        if (res.ok) {
          const data = await res.json();
          if (alive && Array.isArray(data) && data.length > 0) {
            setProducts(data.map(apiToProduct));
          } else if (alive) {
            setProducts(MOCK_PRODUCTS);
          }
        } else {
          if (alive) setProducts(MOCK_PRODUCTS);
        }
      } catch {
        if (alive) setProducts(MOCK_PRODUCTS);
      } finally {
        if (alive) setLoaded(true);
      }
    }
    load();
    return () => { alive = false; };
  }, []);

  const activeProducts = loaded ? products : MOCK_PRODUCTS;

  // Build category tabs dynamically from live data
  const extraTabs = [...new Set(activeProducts.map((p) => p.category.toUpperCase()))].filter(
    (name) => !BASE_FILTER_TABS.includes(name)
  );
  const filterTabs = [...BASE_FILTER_TABS, ...extraTabs];

  const filteredProducts =
    selectedCategory === "ALL"
      ? activeProducts
      : activeProducts.filter((p) => p.category.toUpperCase() === selectedCategory.toUpperCase());

  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [updateScrollButtons, products.length]);

  const scrollByAmount = (amount: number) => {
    scrollRef.current?.scrollBy({ left: amount, behavior: "smooth" });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.4;
    scrollRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const stopDragging = () => {
    isDraggingRef.current = false;
  };

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 border-t border-white/[0.08]">
      {/* Header row */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-wider font-heading">
            <span className="text-white">TOP PICKS </span>
            <span className="text-[#71717A]">FOR YOU</span>
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Handpicked authentic nutrition stacks certified for Sri Lankan athletes.
          </p>
        </div>

        {/* Interactive Category Filter Pill Tabs */}
        <div className="relative max-w-full lg:max-w-[58%]">
          {canScrollLeft && (
            <div className="absolute inset-y-0 left-0 z-10 flex items-center pr-6 pb-2 lg:pb-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/85 to-transparent">
              <button
                type="button"
                onClick={() => scrollByAmount(-220)}
                aria-label="Scroll categories left"
                className="w-7 h-7 rounded-full bg-[#141418] border border-white/15 hover:border-[#E2C275]/60 flex items-center justify-center text-[#E2C275] text-sm font-bold shadow-md cursor-pointer transition-colors"
              >
                ‹
              </button>
            </div>
          )}

          <div
            ref={scrollRef}
            onScroll={updateScrollButtons}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={stopDragging}
            onMouseLeave={stopDragging}
            className={`flex items-center gap-2 overflow-x-auto scroll-smooth pb-2 lg:pb-0 cursor-grab active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              canScrollLeft ? "pl-9" : ""
            } ${canScrollRight ? "pr-10" : ""}`}
          >
            {filterTabs.map((tab) => {
              const isActive = selectedCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={(e) => {
                    setSelectedCategory(tab);
                    e.currentTarget.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider shrink-0 select-none cursor-pointer transition-all ${
                    isActive ? "btn-lironfit-gold" : "btn-lironfit-dark text-[#A1A1AA]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {canScrollRight && (
            <div className="absolute inset-y-0 right-0 z-10 flex items-center pl-6 pb-2 lg:pb-0 bg-gradient-to-l from-[#09090B] via-[#09090B]/85 to-transparent">
              <button
                type="button"
                onClick={() => scrollByAmount(220)}
                aria-label="Scroll categories right"
                className="w-7 h-7 rounded-full bg-[#141418] border border-white/15 hover:border-[#E2C275]/60 flex items-center justify-center text-[#E2C275] text-sm font-bold shadow-md cursor-pointer transition-colors"
              >
                ›
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* 4-Column Responsive Product Grid */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some", margin: "0px 0px -40px 0px" }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        {!loaded
          ? Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))
          : filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
      </motion.div>

      {/* Bottom Catalog Redirect Strip */}
      <div className="mt-12 text-center">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider btn-lironfit-dark shadow-md"
        >
          <span>Explore Entire Supplement Catalog (200+ Products)</span>
          <ArrowRight className="w-4 h-4 text-[#E2C275]" />
        </Link>
      </div>
    </section>
  );
}
