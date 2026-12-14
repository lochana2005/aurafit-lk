"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { Plus, Search, Pencil, Trash2, RefreshCw } from "lucide-react";
import { ProductCategory } from "@/data/mockProducts";
import { formatLKR, getKokoTotal, getKokoInstallment } from "@/lib/pricing";
import StudioImage from "@/components/StudioImage";
import { useAdminCache } from "@/context/AdminCacheContext";
import { VaultListSkeleton } from "@/components/ui/PremiumSkeletons";

// Shape returned by /api/products (includes nested category & brand)
interface ApiProduct {
  id:           string;
  slug:         string;
  name:         string;
  sku:          string;
  coverImage:   string;
  flavors:      string[];
  cashPrice:    number;
  originalPrice:number | null;
  costPrice:    number;
  stock:        number;
  lowStockLimit:number;
  highlightTag: string | null;
  trainingGoal: string;
  isActive:     boolean;
  status?:      { id: string; code: string; label: string; badgeColor: string };
  category:     { id: string; name: string };
  brand:        { id: string; name: string };
}

const CATEGORIES: ProductCategory[] = [
  "Whey Protein","Mass Gainer","Creatine","Pre Workout","BCAA","Amino","Fat Burner","Multivitamins",
];

function AdminProductsContent() {
  const { getCached, getCacheAgeMs, setCached, invalidateCache } = useAdminCache();
  const initialCached = getCached<ApiProduct[]>("products");
  const [products,  setProducts]  = useState<ApiProduct[]>(initialCached ?? []);
  const [loading,   setLoading]   = useState(!initialCached);
  const [search,    setSearch]    = useState("");
  const [catFilter, setCatFilter] = useState("ALL");

  // â”€â”€ Fetch from MySQL API â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const fetchProducts = async () => {
    if (products.length === 0) setLoading(true);
    try {
      const res = await fetch("/api/products?includeInactive=true");
      if (res.ok) {
        const data: ApiProduct[] = await res.json();
        setProducts(data);
        setCached("products", data);
      }
    } catch (err) {
      console.error("Failed to fetch products:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    const cached = getCached<ApiProduct[]>("products");
    const age = getCacheAgeMs("products");
    if (cached && age !== null && age < 60_000) {
      setLoading(false);
      return;
    }

    async function load() {
      if (!cached) setLoading(true);
      try {
        const res = await fetch("/api/products?includeInactive=true");
        if (res.ok && alive) {
          const data: ApiProduct[] = await res.json();
          setProducts(data);
          setCached("products", data);
        }
      } catch (err) {
        console.error("Failed to fetch products:", err);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => { alive = false; };
  }, [getCached, getCacheAgeMs, setCached]);

  // â”€â”€ Toggle active (soft) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const toggleActive = async (p: ApiProduct) => {
    const optimistic = products.map((x) => x.id === p.id ? { ...x, isActive: !x.isActive } : x);
    setProducts(optimistic);
    setCached("products", optimistic);
    try {
      await fetch(`/api/products/${p.id}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ isActive: !p.isActive }),
      });
      invalidateCache("products");
    } catch {
      setProducts(products); // revert
    }
  };

  // â”€â”€ Soft delete â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const deleteProduct = async (id: string) => {
    if (!confirm("Archive this supplement? It will be hidden from the storefront.")) return;
    setProducts((prev) => prev.filter((p) => p.id !== id));
    try {
      await fetch(`/api/products/${id}`, { method: "DELETE" });
    } catch {
      fetchProducts(); // refetch on error
    }
  };

  // â”€â”€ Filter â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (catFilter !== "ALL" && p.category.name !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, search, catFilter]);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="sticky top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-4 bg-[#09090B] border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search supplement name, brand, or SKU..."
              className="w-full bg-[#16161C] border border-white/12 focus:border-[#E2C275] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none"
            />
          </div>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            aria-label="Filter by category"
            className="bg-[#16161C] border border-white/12 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <button
            type="button"
            onClick={fetchProducts}
            className="p-2.5 rounded-xl bg-[#16161C] border border-white/12 text-zinc-400 hover:text-[#E2C275] hover:border-[#E2C275]/40 cursor-pointer"
            title="Refresh from MySQL"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <Link
          href="/admin/products/new"
          className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>ADD NEW SUPPLEMENT</span>
        </Link>
      </div>

      {/* Product Table */}
      <div className="bg-[#111115] border border-white/10 rounded-2xl p-5 overflow-x-auto">
        {loading ? (
          <div className="py-16 text-center text-xs text-zinc-500 uppercase tracking-widest animate-pulse">
            Loading from MySQLâ€¦
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-xs text-zinc-500 uppercase tracking-widest">
            {search || catFilter !== "ALL" ? "No matching supplements" : "No supplements yet â€” add your first!"}
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-zinc-400 uppercase text-[11px] tracking-wider">
                <th className="pb-3 pr-4">Supplement</th>
                <th className="pb-3 pr-4">Category</th>
                <th className="pb-3 pr-4">Cost Price</th>
                <th className="pb-3 pr-4">Selling Price</th>
                <th className="pb-3 pr-4">Unit Profit</th>
                <th className="pb-3 pr-4">KOKO 3x (+9%)</th>
                <th className="pb-3 pr-4">Stock</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.map((p) => {
                const unitProfit = p.cashPrice - p.costPrice;
                const isPos = unitProfit >= 0;
                return (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-11 h-11 rounded-lg bg-[#09090B] border border-white/10 p-1 shrink-0 overflow-hidden">
                          <StudioImage
                            src={p.coverImage}
                            alt={p.name}
                            fill
                            sizes="44px"
                            objectFit="contain"
                            fallbackLabel={p.name}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold uppercase text-[#E2C275]">{p.brand.name}</div>
                          <div className="font-semibold text-white truncate max-w-[240px]">{p.name}</div>
                          {p.highlightTag && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-[#E2C275]/15 text-[#E2C275] text-[9px] font-bold">{p.highlightTag}</span>
                          )}
                          <div className="text-[10px] font-mono text-zinc-500 mt-0.5">{p.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-zinc-300 whitespace-nowrap">{p.category.name}</td>
                    <td className="py-3.5 pr-4 font-mono text-zinc-400 whitespace-nowrap">{formatLKR(p.costPrice ?? 0, false)}</td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <div className="font-bold text-white font-mono">{formatLKR(p.cashPrice ?? 0, false)}</div>
                      {p.originalPrice && p.originalPrice > (p.cashPrice ?? 0) && (
                        <div className="text-[11px] font-mono text-zinc-500 line-through">{formatLKR(p.originalPrice, false)}</div>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold border ${isPos ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300" : "bg-red-500/15 border-red-500/35 text-red-300"}`}>
                        {isPos ? "+" : "-"}{formatLKR(Math.abs(unitProfit), false)}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 text-zinc-300 whitespace-nowrap">
                      <div className="font-semibold text-[#A78BFA]">3 Ã— {formatLKR(getKokoInstallment(p.cashPrice), false)}</div>
                      <div className="text-[11px] text-zinc-500">Total {formatLKR(getKokoTotal(p.cashPrice), false)}</div>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold ${p.stock <= p.lowStockLimit ? "bg-red-500/15 text-red-300 border border-red-400/30" : "bg-[#16161C] text-zinc-200 border border-white/10"}`}>
                        {p.stock} units
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <button
                        type="button"
                        data-no-glint
                        onClick={() => toggleActive(p)}
                        style={
                          p.status?.badgeColor
                            ? {
                                borderColor: `${p.status.badgeColor}55`,
                                color: p.status.badgeColor,
                                backgroundColor: `${p.status.badgeColor}18`,
                              }
                            : undefined
                        }
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border"
                      >
                        {p.status?.label || (p.isActive ? "Active" : "Inactive")}
                      </button>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          aria-label={`Edit ${p.name}`}
                          className="p-2 rounded-lg bg-[#16161C] border border-white/10 text-zinc-300 hover:text-[#E2C275] hover:border-[#E2C275]/45 cursor-pointer inline-flex"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          data-no-glint
                          onClick={() => deleteProduct(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="p-2 rounded-lg bg-[#16161C] border border-white/10 text-zinc-400 hover:text-red-400 hover:border-red-400/45 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-xs text-zinc-500 uppercase tracking-widest">Loading Products Studioâ€¦</div>}>
      <AdminProductsContent />
    </Suspense>
  );
}
