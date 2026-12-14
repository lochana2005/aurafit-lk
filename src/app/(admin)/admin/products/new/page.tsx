"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Upload,
  Plus,
  Check,
  Star,
  Trash2,
  Link as LinkIcon,
  ShieldCheck,
  ShoppingCart,
  X,
  Loader2,
  Sparkles,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { ProductCategory, FitnessGoal } from "@/data/mockProducts";
import {
  formatLKR,
  getKokoTotal,
  getKokoInstallment,
  ProductDiscountType,
  calculateProductPricing,
} from "@/lib/pricing";
import ProductProfitSection from "@/components/admin/ProductProfitSection";
import BnplInstallmentBadges from "@/components/product/BnplInstallmentBadges";
import { uploadImageFile } from "@/lib/uploadImage";
import { normalizeTransparentArtwork } from "@/lib/imageNormalize";
import { useAdminCache } from "@/context/AdminCacheContext";

// DB shapes returned from /api/*
interface DbCategory { id: string; name: string; slug: string; isActive: boolean; }
interface DbBrand    { id: string; name: string; slug: string; isActive: boolean; }
interface DbProductSummary {
  id: string;
  name: string;
  slug: string;
  sku: string;
  barcode?: string | null;
  stock: number;
  costPrice: number;
  cashPrice: number;
  originalPrice?: number | null;
  coverImage?: string | null;
}

const FALLBACK_CATEGORIES: ProductCategory[] = [
  "Whey Protein","Mass Gainer","Creatine","Pre Workout","BCAA","Amino","Fat Burner","Multivitamins",
];
const GOALS: FitnessGoal[] = ["Muscle Gain","Lean Cutting","Strength & Power","Recovery"];
const BADGES = ["","BEST SELLER","TOP RATED","VERIFIED ORIGINAL","NEW"] as const;

export default function AdminNewProductPage() {
  const router = useRouter();
  const { invalidateCache } = useAdminCache();

  // â”€â”€ API-fetched categories & brands â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [dbCategories, setDbCategories] = useState<DbCategory[]>([]);
  const [dbBrands,     setDbBrands]     = useState<DbBrand[]>([]);
  const [dbProducts,   setDbProducts]   = useState<DbProductSummary[]>([]);
  const [loadingMeta,  setLoadingMeta]  = useState(true);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const [catRes, brandRes, prodRes] = await Promise.all([
          fetch("/api/categories"),
          fetch("/api/brands"),
          fetch("/api/products?includeInactive=true"),
        ]);
        const cats:   DbCategory[]       = catRes.ok   ? await catRes.json()   : [];
        const brands: DbBrand[]          = brandRes.ok  ? await brandRes.json() : [];
        const prods:  DbProductSummary[] = prodRes.ok   ? await prodRes.json()  : [];
        if (alive) {
          setDbCategories(cats.filter((c) => c.isActive));
          setDbBrands(brands.filter((b) => b.isActive));
          setDbProducts(Array.isArray(prods) ? prods : []);
        }
      } catch {
        // fall back to static lists
      } finally {
        if (alive) setLoadingMeta(false);
      }
    }
    load();
    return () => { alive = false; };
  }, []);

  const categoryNames = dbCategories.length > 0
    ? dbCategories.map((c) => c.name)
    : FALLBACK_CATEGORIES;

  const brandOptions = dbBrands.length > 0
    ? [...dbBrands.map((b) => b.name), "Custom Brand"]
    : ["Optimum Nutrition","Dymatize","MuscleTech","Applied Nutrition","Ronnie Coleman","Cellucor","Custom Brand"];

  // â”€â”€ Form state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name,            setName]           = useState("");
  const [brandSelect,     setBrandSelect]    = useState("Optimum Nutrition");
  const [customBrand,     setCustomBrand]    = useState("");
  const [category,        setCategory]       = useState<string>("Whey Protein");
  const [goal,            setGoal]           = useState<FitnessGoal>("Muscle Gain");
  const [weight,          setWeight]         = useState("");
  const [servingsCount,   setServingsCount]  = useState("");
  const [flavors,         setFlavors]        = useState<string[]>([]);
  const [flavorInput,     setFlavorInput]    = useState("");
  const [costPrice,       setCostPrice]      = useState<number>(0);
  const [regularPrice,    setRegularPrice]   = useState<number>(0);
  const [discountType,    setDiscountType]   = useState<ProductDiscountType>("fixed_lkr");
  const [discountValue,   setDiscountValue]  = useState<number>(0);
  const [stockCount,      setStockCount]     = useState<number>(20);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(5);
  const [batchCode,       setBatchCode]      = useState("");
  const [badge,           setBadge]          = useState<""|"BEST SELLER"|"TOP RATED"|"VERIFIED ORIGINAL"|"NEW"|"HOT DEAL">("NEW");
  const [badgeManuallyOverridden, setBadgeManuallyOverridden] = useState(false);
  const [images,          setImages]         = useState<string[]>([]);
  const [imageUrlInput,   setImageUrlInput]  = useState("");
  const [highlightsText,  setHighlightsText] = useState("");
  const [highlightInput,  setHighlightInput] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting]   = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [removingBg, setRemovingBg] = useState(false);
  const [scanningAi, setScanningAi] = useState(false);
  const [aiAutoFilled, setAiAutoFilled] = useState(false);
  const [toast,      setToast]        = useState<string | null>(null);
  const [restockModalOpen, setRestockModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<1 | 2>(1);
  const [replacePhoto, setReplacePhoto] = useState(false);
  const [restocking, setRestocking] = useState(false);

  const duplicateMatch = useMemo(() => {
    const cleanName = name.trim().toLowerCase();
    const cleanBatch = batchCode.trim().toUpperCase();
    if (!cleanName && !cleanBatch) return null;
    return (
      dbProducts.find(
        (p) =>
          (cleanName && p.name.trim().toLowerCase() === cleanName) ||
          (cleanBatch && (p.barcode || "").trim().toUpperCase() === cleanBatch)
      ) ?? null
    );
  }, [name, batchCode, dbProducts]);

  const handleScanWithAi = useCallback(
    async (imageOverride?: string) => {
      const targetImage = imageOverride || images[0];
      if (!targetImage || scanningAi) return;

      setScanningAi(true);
      try {
        const res = await fetch("/api/ai/scan-product", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: targetImage,
            categories: dbCategories.map((c) => c.name),
            brands: dbBrands.map((b) => b.name),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "AI label scan failed.");
        }

        if (data.title) setName(data.title);
        if (data.brandName) {
          const matchedBrand = dbBrands.find(
            (b) => b.name.toLowerCase() === data.brandName.toLowerCase()
          );
          if (matchedBrand) {
            setBrandSelect(matchedBrand.name);
          } else {
            setBrandSelect("Custom Brand");
            setCustomBrand(data.brandName);
          }
        }
        if (data.categoryName) {
          const matchedCat = dbCategories.find(
            (c) => c.name.toLowerCase() === data.categoryName.toLowerCase()
          );
          if (matchedCat) setCategory(matchedCat.name);
        }
        if (data.trainingGoal) setGoal(data.trainingGoal as FitnessGoal);
        if (data.weight) setWeight(data.weight);
        if (data.servings) setServingsCount(data.servings);
        if (Array.isArray(data.flavors) && data.flavors.length > 0) {
          setFlavors(data.flavors);
        }
        if (data.description) setDescription(data.description);
        if (Array.isArray(data.keyBenefits) && data.keyBenefits.length > 0) {
          setHighlightsText(data.keyBenefits.join("\n"));
        }
        setAiAutoFilled(true);
        setToast("âœ¨ Auto-filled by LironFit AI â€” review & edit anytime");
        setTimeout(() => setToast(null), 3500);
      } catch (err) {
        setToast(err instanceof Error ? err.message : "AI scan failed.");
        setTimeout(() => setToast(null), 3500);
      } finally {
        setScanningAi(false);
      }
    },
    [images, scanningAi, dbCategories, dbBrands]
  );

  const downscaleImageToBlob = async (
    src: string,
    maxDim = 1024
  ): Promise<Blob> => {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image load failed"));
        img.src = src;
      });
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/png", 0.92)
        );
        if (blob) return blob;
      }
    } catch {
      // fallback to direct fetch
    }
    const res = await fetch(src);
    return res.blob();
  };

  const runWorkerBgRemoval = async (imageBlob: Blob): Promise<Blob> => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(
        new URL("@/workers/bgRemove.worker.ts", import.meta.url),
        { type: "module" }
      );
      const requestId = `bg_${Date.now()}`;
      return await new Promise<Blob>((resolve, reject) => {
        if (!worker) {
          reject(new Error("Worker unavailable"));
          return;
        }
        worker.onmessage = (
          e: MessageEvent<{ id: string; ok: boolean; blob?: Blob; error?: string }>
        ) => {
          if (e.data.id !== requestId) return;
          if (e.data.ok && e.data.blob) {
            resolve(e.data.blob);
          } else {
            reject(new Error(e.data.error || "Worker background removal failed"));
          }
        };
        worker.onerror = (err) => {
          reject(new Error(err.message || "Worker error"));
        };
        worker.postMessage({ id: requestId, imageBlob });
      });
    } catch {
      const { removeBackground } = await import("@imgly/background-removal");
      return removeBackground(imageBlob, {
        model: "isnet_quint8",
        output: { format: "image/png", quality: 0.9 },
      });
    } finally {
      worker?.terminate();
    }
  };

  const handleRemoveSelectedBg = async () => {
    const targetIdx = Math.min(selectedImageIndex, Math.max(0, images.length - 1));
    const src = images[targetIdx];
    if (!src || removingBg || uploadingImages) return;

    setRemovingBg(true);
    try {
      const inputBlob = await downscaleImageToBlob(src, 1024);
      const resultBlob = await runWorkerBgRemoval(inputBlob);
      const normalizedBlob = await normalizeTransparentArtwork(resultBlob, 400, 0.14);
      const processed = new File([normalizedBlob], "nobg.png", { type: "image/png" });
      const url = await uploadImageFile(processed, "lironfit/products");
      setImages((prev) => prev.map((item, i) => (i === targetIdx ? url : item)));
      setToast("âœ¨ Background removed & uploaded!");
      setTimeout(() => setToast(null), 2500);
    } catch (err) {
      console.warn("Background removal failed:", err);
      setToast("Background removal failed for this image.");
      setTimeout(() => setToast(null), 3000);
    } finally {
      setRemovingBg(false);
    }
  };

  // â”€â”€ Image helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleFilesSelected = async (files: FileList | null) => {
    if (!files) return;
    const selected = Array.from(files).slice(0, Math.max(0, 4 - images.length));
    if (selected.length === 0) return;

    const wasEmpty = images.length === 0;
    setUploadingImages(true);
    try {
      const uploadedUrls = await Promise.all(
        selected.map((file) => uploadImageFile(file, "lironfit/products"))
      );
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 4));
      if (wasEmpty) setSelectedImageIndex(0);
      if (wasEmpty && uploadedUrls[0] && !name.trim()) {
        void handleScanWithAi(uploadedUrls[0]);
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingImages(false);
    }
  };
  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed || images.length >= 4) return;
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput("");
  };
  const handleMakePrimary = (idx: number) => {
    if (idx === 0) return;
    setImages((prev) => { const next = [...prev]; const [picked] = next.splice(idx, 1); return [picked, ...next]; });
  };
  const handleRemoveImage = (idx: number) => setImages((prev) => prev.filter((_, i) => i !== idx));

  // â”€â”€ Flavor helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleAddFlavor = () => {
    const cleaned = flavorInput.trim();
    if (!cleaned) return;
    if (!flavors.includes(cleaned)) setFlavors((prev) => [...prev, cleaned]);
    setFlavorInput("");
  };

  // â”€â”€ Derived values â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const resolvedBrand = brandSelect === "Custom Brand" ? (customBrand.trim() || "LironFit Import") : brandSelect;
  const weightLabel   = `${weight.trim()}${servingsCount.trim() ? ` Â· ${servingsCount.trim()}` : ""}`;
  const pricing       = calculateProductPricing(regularPrice, costPrice, discountType, discountValue);
  const price         = pricing.finalSellingPrice;
  const validOrig     = discountType !== "none" && pricing.regularPrice > pricing.finalSellingPrice ? pricing.regularPrice : undefined;

  // â”€â”€ Submit â†’ POST /api/products â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const resetForm = useCallback(() => {
    setImages([]);
    setSelectedImageIndex(0);
    setImageUrlInput("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    setName("");
    setBrandSelect(brandOptions[0] || "Optimum Nutrition");
    setCustomBrand("");
    setCategory(categoryNames[0] || "Whey Protein");
    setGoal("Muscle Gain");
    setWeight("");
    setServingsCount("");
    setFlavors([]);
    setFlavorInput("");
    setCostPrice(0);
    setRegularPrice(0);
    setDiscountType("fixed_lkr");
    setDiscountValue(0);
    setStockCount(20);
    setLowStockThreshold(5);
    setBatchCode("");
    setBadge("NEW");
    setBadgeManuallyOverridden(false);
    setHighlightsText("");
    setHighlightInput("");
    setDescription("");
    setAiAutoFilled(false);
  }, [brandOptions, categoryNames]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !name.trim()) return;

    if (duplicateMatch) {
      setModalStep(1);
      setReplacePhoto(images.length > 0);
      setRestockModalOpen(true);
      return;
    }

    // Resolve DB IDs
    const matchedCategory = dbCategories.find((c) => c.name === category);
    const matchedBrand    = dbBrands.find((b) => b.name === resolvedBrand);

    if (!matchedCategory || (!matchedBrand && brandSelect !== "Custom Brand")) {
      setToast("âš ï¸ Category/brand not found in DB");
      setTimeout(() => setToast(null), 3000);
      return;
    }

    setSubmitting(true);
    try {
      const sku = `AF-${Date.now()}`;
      const payload = {
        name:         name.trim(),
        sku,
        barcode:      batchCode.trim().toUpperCase() || null,
        categoryId:   matchedCategory.id,
        brandId:      matchedBrand?.id,
        customBrandName: !matchedBrand ? resolvedBrand : undefined,
        trainingGoal: goal,
        weight:       weight.trim() || "5.0 lbs",
        servings:     parseInt(servingsCount) || 30,
        flavors:      flavors.length > 0 ? flavors : ["Unflavored"],
        costPrice:    pricing.costPrice,
        cashPrice:    price,
        originalPrice:validOrig ?? null,
        discountType,
        discountValue,
        stock:        Number(stockCount),
        lowStockLimit:Number(lowStockThreshold),
        highlightTag: badge || null,
        keyHighlights:highlightsText.split("\n").map((l) => l.trim()).filter(Boolean),
        coverImage:   images[0] || "/images/products/gold-standard-isolate.png",
        galleryImages:images.slice(0, 4),
        description:  description.trim() || null,
      };

      const res = await fetch("/api/products", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "API error");
      }

      invalidateCache("products");
      resetForm();
      setToast("âœ… New Supplement Published to MySQL");
      setTimeout(() => {
        setToast(null);
        router.push("/admin/products");
      }, 1200);
    } catch (err) {
      console.error(err);
      setToast(err instanceof Error ? `âŒ ${err.message}` : "âŒ Failed to save â€” check console");
      setTimeout(() => setToast(null), 4000);
    } finally {
      setSubmitting(false);
    }
  }, [name, duplicateMatch, category, brandSelect, resolvedBrand, goal, weight, servingsCount, flavors, pricing, price, validOrig, discountType, discountValue, highlightsText, stockCount, lowStockThreshold, batchCode, badge, images, description, dbCategories, dbBrands, router, submitting]);

  const handleConfirmRestock = async (updatePrices: boolean) => {
    if (!duplicateMatch || restocking) return;
    setRestocking(true);
    try {
      const addQty = Math.max(0, Number(stockCount || 0));
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: duplicateMatch.id,
          addStock: addQty,
          updatePrices,
          costPrice: pricing.costPrice,
          cashPrice: price,
          originalPrice: validOrig ?? null,
          ...(replacePhoto && images[0]
            ? { image: images[0], images: images.slice(0, 4) }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update stock.");
      }

      const newTotal = duplicateMatch.stock + addQty;
      setRestockModalOpen(false);
      invalidateCache("products");
      resetForm();
      setToast(`âœ… Vault updated: ${duplicateMatch.name} now has ${newTotal} units in stock.`);
      setTimeout(() => {
        setToast(null);
        router.push("/admin/products");
      }, 1200);
    } catch (err) {
      setToast(err instanceof Error ? `âŒ ${err.message}` : "âŒ Failed to restock product.");
      setTimeout(() => setToast(null), 3500);
    } finally {
      setRestocking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed top-5 right-5 z-[9999] px-5 py-3 rounded-xl bg-[#111115] border border-[#E2C275]/40 text-sm font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}

      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-[#E2C275] transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products &amp; Stock</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wide text-white font-heading">
            PUBLISH NEW SUPPLEMENT TO VAULT
          </h1>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              invalidateCache("products");
      resetForm();
              setToast("Form cleared");
              setTimeout(() => setToast(null), 2000);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-[#E2C275]/60 hover:text-[#E2C275] transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Form</span>
          </button>

          <Link
            href="/admin/products"
            className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-dark"
          >
            Cancel
          </Link>
        </div>
      </div>

      {/* 2-Column Full-Page Studio */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start"
      >
        {/* Left Column (8 cols): Full Form */}
        <div className="xl:col-span-8 space-y-6">
          {/* Card 1: Multi-Photo Uploader */}
          <div className="bg-[#111115] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold uppercase tracking-wider text-white font-heading">
                  1. Supplement Photography ({images.length}/4)
                </h2>
                <span className="text-xs text-zinc-400">
                  First image is the Primary Storefront Cover
                </span>
              </div>

              <button
                type="button"
                disabled={images.length === 0 || removingBg || uploadingImages}
                onClick={handleRemoveSelectedBg}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#09090B] border border-[#E2C275]/45 text-[#E2C275] hover:bg-[#E2C275] hover:text-black disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {removingBg ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Removing background...</span>
                  </>
                ) : (
                  <span>âœ‚ï¸ Remove BG (Selected Photo)</span>
                )}
              </button>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleFilesSelected(e.dataTransfer.files); }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/15 hover:border-[#E2C275]/60 rounded-2xl bg-[#09090B] p-6 text-center cursor-pointer transition-colors"
            >
              <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={(e) => handleFilesSelected(e.target.files)} className="hidden" />
              {uploadingImages ? (
                <>
                  <Loader2 className="w-7 h-7 text-[#E2C275] mx-auto mb-2 animate-spin" />
                  <p className="text-sm font-semibold text-[#E2C275]">Uploading &amp; optimizing photosâ€¦</p>
                </>
              ) : (
                <>
                  <Upload className="w-7 h-7 text-[#E2C275] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-white">Drag &amp; drop supplement photos here, or click to browse</p>
                  <p className="text-xs text-zinc-400 mt-1">Supports PNG, JPG, WEBP Â· Up to 4 gallery photos</p>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <LinkIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Or paste an image URL (https://... or /images/...)"
                  className="w-full bg-[#09090B] border border-white/12 focus:border-[#E2C275] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none"
                />
              </div>
              <button type="button" data-no-glint onClick={handleAddImageUrl} className="px-4 py-2.5 rounded-xl text-xs font-bold btn-lironfit-dark cursor-pointer">
                Add URL
              </button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {images.map((src, idx) => {
                  const isSelected = idx === selectedImageIndex;
                  return (
                    <div
                      key={`${src.slice(0, 24)}-${idx}`}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`relative aspect-square rounded-xl bg-[#09090B] border overflow-hidden p-2 group cursor-pointer transition-all ${
                        isSelected
                          ? "border-[#E2C275] ring-2 ring-[#E2C275]/35"
                          : "border-white/10 hover:border-white/25"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-contain" />
                      {idx === 0 ? (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#E2C275] text-[#09090B] text-[9px] font-black uppercase">
                          COVER
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-no-glint
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMakePrimary(idx);
                            setSelectedImageIndex(0);
                          }}
                          title="Set as Cover"
                          className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/85 border border-white/15 text-[9px] font-bold text-zinc-200 hover:text-[#E2C275] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          Set as Cover
                        </button>
                      )}
                      {isSelected && idx !== 0 && (
                        <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#E2C275]/20 border border-[#E2C275]/50 text-[#E2C275] text-[9px] font-bold uppercase">
                          SELECTED
                        </span>
                      )}
                      <button
                        type="button"
                        data-no-glint
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveImage(idx);
                          setSelectedImageIndex((prev) => Math.max(0, Math.min(prev, images.length - 2)));
                        }}
                        aria-label="Remove image"
                        className="absolute top-1.5 right-1.5 p-1 rounded bg-black/80 text-zinc-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {removingBg && isSelected && (
                        <div className="pointer-events-none absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-1.5 text-center p-2">
                          <Loader2 className="w-5 h-5 text-[#E2C275] animate-spin" />
                          <span className="text-[10px] font-semibold text-[#E2C275]">
                            Removing BG...
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 2: Specifications & Flavors */}
          <div className="bg-[#111115] border border-white/10 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold uppercase tracking-wider text-white font-heading">
                  2. Specifications &amp; Flavors
                  {loadingMeta && <span className="ml-2 text-xs text-zinc-500 font-normal normal-case">Loading categoriesâ€¦</span>}
                </h2>
                {aiAutoFilled && (
                  <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-[#E2C275]/10 border border-[#E2C275]/30 text-[10px] font-semibold text-[#E2C275]">
                    âœ¨ Auto-filled by AI â€” review &amp; edit anytime
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={images.length === 0 || scanningAi}
                onClick={() => handleScanWithAi()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#09090B] border border-[#E2C275]/40 text-[#E2C275] hover:border-[#38BDF8]/60 hover:text-[#38BDF8] disabled:opacity-45 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {scanningAi ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Scanning supplement label with LironFit AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>âœ¨ AI Scan &amp; Auto-Fill</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-200 mb-2 block">Product Title</label>
              <input
                type="text" required value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Gold Standard 100% Isolate (5 lbs)"
                className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none"
              />
              {duplicateMatch && (
                <p className="text-xs text-[#E2C275] pt-1">
                  Existing Vault item detected â€” publishing will let you merge stock &amp; update prices
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-200 mb-2 block">Brand</label>
                <select value={brandSelect} onChange={(e) => setBrandSelect(e.target.value)} className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none">
                  {brandOptions.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                {brandSelect === "Custom Brand" && (
                  <input type="text" value={customBrand} onChange={(e) => setCustomBrand(e.target.value)} placeholder="Enter custom brand" className="mt-2 w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none" />
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-200 mb-2 block">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none">
                  {categoryNames.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-200 mb-2 block">Training Goal</label>
                <select value={goal} onChange={(e) => setGoal(e.target.value as FitnessGoal)} className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none">
                  {GOALS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-200 mb-2 block">Package Size / Weight</label>
                <input type="text" value={weight} onChange={(e) => setWeight(e.target.value)} className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-200 mb-2 block">Servings Count</label>
                <input type="text" value={servingsCount} onChange={(e) => setServingsCount(e.target.value)} className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-200 mb-2 block">Multi-Flavor Tag Builder</label>
              <div className="flex items-center gap-2">
                <input
                  type="text" value={flavorInput} onChange={(e) => setFlavorInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddFlavor(); } }}
                  placeholder="Type a flavor & press Add"
                  className="flex-1 h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none"
                />
                <button type="button" data-no-glint onClick={handleAddFlavor} className="px-4 py-2.5 rounded-xl text-xs font-bold btn-lironfit-dark inline-flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /><span>Add</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {flavors.map((flav) => (
                  <span key={flav} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16161C] border border-[#E2C275]/30 text-xs text-zinc-200">
                    <span>{flav}</span>
                    <button type="button" data-no-glint onClick={() => setFlavors((prev) => prev.filter((f) => f !== flav))} className="text-zinc-400 hover:text-red-400 cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Card 3: Pricing, Discount & Profit Calculator */}
          <div className="bg-[#111115] border border-white/10 rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-bold uppercase tracking-wider text-white font-heading">
              3. Pricing, Discount &amp; Profit Calculator
            </h2>

            <ProductProfitSection
              costPrice={costPrice}
              regularPrice={regularPrice}
              discountType={discountType}
              discountValue={discountValue}
              onCostPriceChange={setCostPrice}
              onRegularPriceChange={setRegularPrice}
              onDiscountTypeChange={(val) => {
                setDiscountType(val);
                if (!badgeManuallyOverridden) {
                  setBadge(val !== "none" && discountValue > 0 ? "HOT DEAL" : "NEW");
                }
              }}
              onDiscountValueChange={(val) => {
                setDiscountValue(val);
                if (!badgeManuallyOverridden) {
                  setBadge(discountType !== "none" && val > 0 ? "HOT DEAL" : "NEW");
                }
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-200 mb-2 block">Initial Stock</label>
                <input type="number" min={0} value={stockCount} onChange={(e) => setStockCount(Number(e.target.value))} className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-200 mb-2 block">Low-Stock Alert</label>
                <input type="number" min={1} value={lowStockThreshold} onChange={(e) => setLowStockThreshold(Number(e.target.value))} className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between mb-2">
                  <label
                    title="Manufacturer tub lot code for /verify QR check"
                    className="text-sm font-medium text-zinc-200 block"
                  >
                    Batch Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const code = `AF-2026-${Math.floor(1000 + Math.random() * 9000)}`;
                      setBatchCode(code);
                    }}
                    className="text-[11px] font-bold text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    âœ¨ Generate
                  </button>
                </div>
                <input
                  type="text"
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="AF-2026-XXXX"
                  title="Manufacturer tub lot code for /verify QR check"
                  className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#38BDF8] rounded-xl text-[15px] font-mono text-white focus:outline-none uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-200 mb-2 block">Highlight Badge</label>
                <select
                  value={badge}
                  onChange={(e) => {
                    setBadgeManuallyOverridden(true);
                    setBadge(e.target.value as typeof badge);
                  }}
                  className="w-full h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none"
                >
                  {[...BADGES, "HOT DEAL"].map((b) => <option key={b || "none"} value={b}>{b || "None"}</option>)}
                </select>
              </div>
            </div>

            {/* Interactive Key Supplement Highlights Builder */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-zinc-200 mb-2 block">
                Key Supplement Highlights
              </label>

              {highlightsText
                .split("\n")
                .map((l) => l.trim())
                .filter(Boolean).length > 0 && (
                <div className="space-y-2">
                  {highlightsText
                    .split("\n")
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .map((item, idx, arr) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-[#09090B] border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#E2C275] shrink-0" />
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => {
                            const next = [...arr];
                            next[idx] = e.target.value;
                            setHighlightsText(next.join("\n"));
                          }}
                          className="flex-1 min-w-0 bg-transparent border-0 outline-none text-sm text-zinc-100 leading-relaxed"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = arr.filter((_, i) => i !== idx);
                            setHighlightsText(next.join("\n"));
                          }}
                          aria-label="Remove highlight"
                          className="p-1 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const cleaned = highlightInput.trim();
                      if (!cleaned) return;
                      const current = highlightsText
                        .split("\n")
                        .map((l) => l.trim())
                        .filter(Boolean);
                      setHighlightsText([...current, cleaned].join("\n"));
                      setHighlightInput("");
                    }
                  }}
                  placeholder="Add a supplement highlight (e.g., 60g High-Quality Protein per serving)..."
                  className="flex-1 h-12 px-4 bg-[#09090B] border border-white/15 focus:border-[#E2C275] rounded-xl text-[15px] text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const cleaned = highlightInput.trim();
                    if (!cleaned) return;
                    const current = highlightsText
                      .split("\n")
                      .map((l) => l.trim())
                      .filter(Boolean);
                    setHighlightsText([...current, cleaned].join("\n"));
                    setHighlightInput("");
                  }}
                  className="h-12 px-4 rounded-xl text-xs font-bold btn-lironfit-dark inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Highlight</span>
                </button>
              </div>
            </div>

            {/* Spacious Full Product Description */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-zinc-200 block">
                  Full Product Description
                </label>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-zinc-500">
                    {description.length} chars
                  </span>
                  {images.length > 0 && (
                    <button
                      type="button"
                      disabled={scanningAi}
                      onClick={() => handleScanWithAi()}
                      className="text-xs font-semibold text-[#E2C275] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      âœ¨ Re-Scan Label
                    </button>
                  )}
                </div>
              </div>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write a persuasive, athlete-focused description..."
                className="w-full min-h-[145px] p-4 rounded-xl bg-[#09090B] border border-white/15 text-[15px] text-zinc-100 leading-relaxed focus:border-[#E2C275] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Sticky Live Storefront Card Preview */}
        <div className="xl:col-span-4 xl:sticky xl:top-24 space-y-5">
          <div className="bg-[#111115] border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#E2C275]">LIVE STOREFRONT PREVIEW</span>
              <span className="text-[11px] font-mono text-zinc-400">{stockCount} in stock</span>
            </div>

            <div className="flex flex-col bg-[#141418] rounded-2xl border border-white/10 overflow-hidden shadow-xl">
              <div className="group relative aspect-square w-full bg-[#0D0D11] border-b border-white/[0.06] overflow-hidden p-4 flex items-center justify-center">
                {/* Golden Radial Core + Sunburst Rays */}
                <div
                  aria-hidden="true"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 52%, rgba(226,194,117,0.45) 0%, rgba(226,194,117,0.16) 40%, transparent 72%)",
                  }}
                  className="pointer-events-none absolute inset-0 z-0 opacity-75 group-hover:opacity-100 transition-opacity duration-500"
                />
                <div
                  aria-hidden="true"
                  style={{
                    background:
                      "repeating-conic-gradient(from 0deg at 50% 52%, rgba(226,194,117,0.24) 0deg 7deg, transparent 7deg 22deg)",
                    maskImage:
                      "radial-gradient(circle at 50% 52%, black 18%, transparent 68%)",
                    WebkitMaskImage:
                      "radial-gradient(circle at 50% 52%, black 18%, transparent 68%)",
                  }}
                  className="pointer-events-none absolute -inset-6 z-0 opacity-70 group-hover:opacity-95 group-hover:rotate-12 transition-all duration-700 ease-out"
                />
                {images[0] ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={images[0]} alt="Preview" className="relative z-10 w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.85)]" />
                ) : (
                  <div className="relative z-10 text-center space-y-2 text-zinc-600">
                    <Upload className="w-8 h-8 mx-auto opacity-50" />
                    <span className="text-[11px] font-mono uppercase tracking-wider block">
                      Upload Cover Photo
                    </span>
                  </div>
                )}
                {badge && (
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded text-[9px] font-black tracking-wider uppercase text-[#09090B] bg-gradient-to-r from-[#E5C76B] to-[#C9A227]">{badge}</span>
                  </div>
                )}
                <div className="absolute top-3 right-3 inline-flex items-center gap-1 bg-[#09090B]/85 border border-[#E2C275]/40 text-[#E2C275] text-[10px] font-bold px-2 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3" /><span>VERIFIED</span>
                </div>
                <div className="absolute bottom-3 left-3">
                  <span className="inline-block bg-[#09090B]/85 border border-white/10 text-zinc-300 text-[11px] font-medium px-2.5 py-1 rounded-md">{weightLabel}</span>
                </div>
              </div>

              <div className="p-4 sm:p-5 flex flex-col">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider whitespace-nowrap overflow-hidden text-ellipsis">
                  <span className="text-[#E2C275]">{resolvedBrand || "Brand"}</span>
                  <span className="text-zinc-600">â€¢</span>
                  <span className="text-zinc-400">{category || "Category"}</span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold leading-[1.35] text-white min-h-[2.75rem]">
                  {name.trim() || "Product Title Preview"}
                </h3>
                <div className="mt-3 pt-3 border-t border-white/[0.06]">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-white">{formatLKR(price || 0, true)}</span>
                    {validOrig && <span className="text-xs text-zinc-500 line-through">{formatLKR(validOrig, true)}</span>}
                  </div>
                  <BnplInstallmentBadges variant="card" price={price || 0} />
                  <div className="mt-3 w-full py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-[#1C1C21] border border-white/12 text-white flex items-center justify-center gap-2">
                    <ShoppingCart className="w-4 h-4" /><span>Add to Cart</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || removingBg}
              className="w-full py-3.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider btn-lironfit-gold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 stroke-[2.5]" />}
              <span>{submitting ? "PUBLISHING TO VAULT..." : "Publish Supplement to Store"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* 2-Step Restock & Price Update Modal */}
      {restockModalOpen && duplicateMatch && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => !restocking && setRestockModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-[#111115] border border-[#E2C275]/30 p-6 sm:p-7 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#E2C275]">
                  STEP {modalStep} OF 2 â€¢ VAULT RESTOCK
                </span>
                <h3 className="text-lg font-black uppercase tracking-wide text-white font-heading">
                  {modalStep === 1 ? "Confirm Stock Addition" : "Confirm Price & Photo Update"}
                </h3>
              </div>
              <button
                type="button"
                disabled={restocking}
                onClick={() => setRestockModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalStep === 1 ? (
              <div className="space-y-5">
                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#09090B] border border-white/10">
                  {duplicateMatch.coverImage && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={duplicateMatch.coverImage}
                      alt={duplicateMatch.name}
                      className="w-12 h-12 rounded-xl object-contain bg-[#16161C] border border-white/10 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{duplicateMatch.name}</p>
                    <p className="text-xs font-mono text-zinc-400">{duplicateMatch.id}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 rounded-xl bg-[#09090B] border border-white/10">
                    <span className="text-[10px] text-zinc-400 uppercase block">Current Vault</span>
                    <span className="text-lg font-black font-mono text-white">{duplicateMatch.stock}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#09090B] border border-[#E2C275]/30">
                    <span className="text-[10px] text-[#E2C275] uppercase block">Incoming</span>
                    <span className="text-lg font-black font-mono text-[#E2C275]">+{Number(stockCount || 0)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#09090B] border border-emerald-500/30">
                    <span className="text-[10px] text-emerald-400 uppercase block">New Total</span>
                    <span className="text-lg font-black font-mono text-emerald-400">
                      {duplicateMatch.stock + Number(stockCount || 0)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed">
                  This supplement is already in the Vault. Would you like to add these{" "}
                  <strong className="text-[#E2C275]">+{Number(stockCount || 0)}</strong> units to the existing stock?
                </p>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setRestockModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase btn-lironfit-dark cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStep(2)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase btn-lironfit-gold cursor-pointer"
                  >
                    Yes, Add Stock â†’
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#09090B] border border-white/10 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                      Current Vault Prices
                    </span>
                    <p className="text-zinc-300 font-mono">
                      Cost: {formatLKR(duplicateMatch.costPrice ?? 0, false)}
                    </p>
                    <p className="text-white font-bold font-mono">
                      Selling: {formatLKR(duplicateMatch.cashPrice ?? 0, false)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#09090B] border border-[#E2C275]/35 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#E2C275] block">
                      New Entered Prices
                    </span>
                    <p className="text-zinc-300 font-mono">
                      Cost: {formatLKR(pricing.costPrice, false)}
                    </p>
                    <p className="text-[#E2C275] font-bold font-mono">
                      Selling: {formatLKR(price || 0, false)}
                    </p>
                  </div>
                </div>

                {images.length > 0 && (
                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#09090B] border border-white/10 text-xs text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={replacePhoto}
                      onChange={(e) => setReplacePhoto(e.target.checked)}
                      className="accent-[#E2C275] w-4 h-4 rounded cursor-pointer"
                    />
                    <span>Also replace cover photo with newly uploaded image</span>
                  </label>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={restocking}
                    onClick={() => handleConfirmRestock(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase btn-lironfit-dark cursor-pointer disabled:opacity-50"
                  >
                    {restocking ? "Updating..." : "Update Stock Only (Keep Old Prices)"}
                  </button>
                  <button
                    type="button"
                    disabled={restocking}
                    onClick={() => handleConfirmRestock(true)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase btn-lironfit-gold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {restocking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Update Stock &amp; New Prices</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
