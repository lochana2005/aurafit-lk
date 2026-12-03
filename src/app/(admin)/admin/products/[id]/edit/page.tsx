"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { ProductCategory, FitnessGoal } from "@/data/mockProducts";
import {
  ProductDiscountType,
  calculateProductPricing,
} from "@/lib/pricing";
import ProductProfitSection from "@/components/admin/ProductProfitSection";

interface DbCategory {
  id: string;
  name: string;
}
interface DbBrand {
  id: string;
  name: string;
}
interface StatusOption {
  id: string;
  code: string;
  label: string;
  badgeColor: string;
}

const GOALS: FitnessGoal[] = ["Muscle Gain", "Lean Cutting", "Strength & Power", "Recovery"];
const BADGES = ["", "BEST SELLER", "TOP RATED", "VERIFIED ORIGINAL", "NEW"] as const;

export default function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [brands, setBrands] = useState<DbBrand[]>([]);
  const [generalStatuses, setGeneralStatuses] = useState<StatusOption[]>([]);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [goal, setGoal] = useState<FitnessGoal>("Muscle Gain");
  const [weight, setWeight] = useState("5.0 lbs");
  const [servings, setServings] = useState(30);
  const [flavorsText, setFlavorsText] = useState("Double Rich Chocolate");
  const [costPrice, setCostPrice] = useState(20000);
  const [regularPrice, setRegularPrice] = useState(32500);
  const [discountType, setDiscountType] = useState<ProductDiscountType>("none");
  const [discountValue, setDiscountValue] = useState(0);
  const [stock, setStock] = useState(10);
  const [lowStockLimit, setLowStockLimit] = useState(5);
  const [statusCode, setStatusCode] = useState("ACTIVE");
  const [highlightTag, setHighlightTag] = useState("");
  const [coverImage, setCoverImage] = useState("/images/products/gold-standard-isolate.png");
  const [description, setDescription] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const [prodRes, catRes, brRes, stRes] = await Promise.all([
          fetch(`/api/products/${encodeURIComponent(id)}`),
          fetch("/api/categories?includeInactive=true"),
          fetch("/api/brands?includeInactive=true"),
          fetch("/api/statuses"),
        ]);
        if (!alive) return;

        if (catRes.ok) setCategories(await catRes.json());
        if (brRes.ok) setBrands(await brRes.json());
        if (stRes.ok) {
          const stJson = await stRes.json();
          if (Array.isArray(stJson.generalStatuses)) {
            setGeneralStatuses(stJson.generalStatuses);
          }
        }

        if (prodRes.ok) {
          const p = await prodRes.json();
          setName(p.name || "");
          setSku(p.sku || "");
          setBarcode(p.barcode || "");
          setCategoryId(p.categoryId || "");
          setBrandId(p.brandId || "");
          setGoal((p.trainingGoal || "Muscle Gain") as FitnessGoal);
          setWeight(p.weight || "5.0 lbs");
          setServings(p.servings ?? 30);
          setFlavorsText(Array.isArray(p.flavors) ? p.flavors.join(", ") : "Unflavored");
          setCostPrice(p.costPrice ?? 0);
          setRegularPrice(
            p.originalPrice && p.originalPrice > p.cashPrice ? p.originalPrice : p.cashPrice
          );
          setDiscountType((p.discountType || "none") as ProductDiscountType);
          setDiscountValue(p.discountValue ?? 0);
          setStock(p.stock ?? 0);
          setLowStockLimit(p.lowStockLimit ?? 5);
          setStatusCode(p.status?.code || "ACTIVE");
          setHighlightTag(p.highlightTag || "");
          setCoverImage(p.coverImage || "/images/products/gold-standard-isolate.png");
          setDescription(p.description || "");
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [id]);

  const pricing = calculateProductPricing(regularPrice, costPrice, discountType, discountValue);
  const validOrig =
    discountType !== "none" && pricing.regularPrice > pricing.finalSellingPrice
      ? pricing.regularPrice
      : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          sku: sku.trim(),
          barcode: barcode.trim() || null,
          categoryId,
          brandId,
          trainingGoal: goal as ProductCategory,
          weight: weight.trim(),
          servings: Number(servings) || 30,
          flavors: flavorsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          costPrice: pricing.costPrice,
          cashPrice: pricing.finalSellingPrice,
          originalPrice: validOrig,
          discountType,
          discountValue,
          stock: Number(stock),
          lowStockLimit: Number(lowStockLimit) || 5,
          statusCode,
          highlightTag: highlightTag || null,
          coverImage: coverImage.trim(),
          description: description.trim() || null,
          stockNote: "Edited via Admin Product Studio",
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      setToast("✅ Supplement updated in MySQL!");
      setTimeout(() => router.push("/admin/products"), 900);
    } catch {
      setToast("❌ Failed to save changes");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-xs text-zinc-500 uppercase tracking-widest animate-pulse">
        Loading Supplement Record from MySQL…
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {toast && (
        <div className="fixed top-5 right-5 z-[9999] px-5 py-3 rounded-xl bg-[#111115] border border-[#E2C275]/40 text-sm font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-[#E2C275] transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products &amp; Stock</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
            EDIT SUPPLEMENT
          </h1>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-[#111115] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Product Title</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">SKU</label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm font-mono text-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Barcode (POS)</label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm font-mono text-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Brand</label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Training Goal</label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value as FitnessGoal)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                {GOALS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Status (MySQL Lookup)</label>
              <select
                value={statusCode}
                onChange={(e) => setStatusCode(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                {generalStatuses
                  .filter((s) =>
                    ["ACTIVE", "LOW_STOCK", "OUT_OF_STOCK", "INACTIVE", "DRAFT", "ARCHIVED"].includes(
                      s.code
                    )
                  )
                  .map((s) => (
                    <option key={s.id} value={s.code}>
                      {s.label}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Weight</label>
              <input
                type="text"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Servings</label>
              <input
                type="number"
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Stock Quantity</label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Low-Stock Limit</label>
              <input
                type="number"
                min={1}
                value={lowStockLimit}
                onChange={(e) => setLowStockLimit(Number(e.target.value))}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Highlight Tag</label>
              <select
                value={highlightTag}
                onChange={(e) => setHighlightTag(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                {BADGES.map((b) => (
                  <option key={b || "none"} value={b}>
                    {b || "None"}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Flavors (comma-separated)</label>
              <input
                type="text"
                value={flavorsText}
                onChange={(e) => setFlavorsText(e.target.value)}
                className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>
          </div>

          <ProductProfitSection
            costPrice={costPrice}
            regularPrice={regularPrice}
            discountType={discountType}
            discountValue={discountValue}
            onCostPriceChange={setCostPrice}
            onRegularPriceChange={setRegularPrice}
            onDiscountTypeChange={setDiscountType}
            onDiscountValueChange={setDiscountValue}
          />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Cover Image URL</label>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            href="/admin/products"
            className="px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider btn-aurafit-dark"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider btn-aurafit-gold inline-flex items-center gap-2 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>{saving ? "Saving…" : "Save Changes to MySQL"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
