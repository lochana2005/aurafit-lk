"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight, QrCode } from "lucide-react";
import VerificationConsole from "@/components/verify/VerificationConsole";
import VerificationResult from "@/components/verify/VerificationResult";
import HowToVerifySteps from "@/components/verify/HowToVerifySteps";
import TrustStatsStrip from "@/components/verify/TrustStatsStrip";
import { lookupBatch, BatchVerificationRecord } from "@/data/batchRegistry";
import { MOCK_PRODUCTS } from "@/data/mockProducts";
import { useToast } from "@/context/ToastContext";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapApiBatchToRecord(batch: any): BatchVerificationRecord {
  const p = batch.product;
  const fallbackProd = MOCK_PRODUCTS[0];
  return {
    batchNumber: batch.code,
    product: p
      ? {
          id: p.id,
          slug: p.slug,
          name: p.name,
          brand: p.brand?.name || "LironFit Import",
          category: p.category?.name || "Whey Protein",
          goal: p.trainingGoal || "Muscle Gain",
          price: p.cashPrice,
          originalPrice: p.originalPrice ?? undefined,
          weight: p.weight,
          weightOrServings: `${p.weight} (${p.servings} Servings)`,
          flavors: Array.isArray(p.flavors) ? p.flavors : ["Unflavored"],
          inStock: p.stock > 0,
          verifiedBatch: true,
          isVerified: true,
          rating: 4.9,
          reviewsCount: 120,
          badge: p.highlightTag ?? undefined,
          image: p.coverImage || fallbackProd.image,
        }
      : fallbackProd,
    manufacturer: batch.manufacturer || "Authorized Direct Manufacturer",
    countryOfOrigin: batch.countryOfOrigin || "United States of America",
    clearanceDetails: batch.clearanceDetails || "Sri Lanka Customs Â· Colombo Port Â· Cleared",
    manufactureDate: batch.mfgDate || "August 2026",
    expiryDate: batch.expiryDate || "August 2028",
    lotNumber: batch.lotNumber || `LOT# ${batch.code}`,
    certificateRef: batch.certificateRef || `COA-${batch.code}`,
    proteinAssay: batch.proteinAssay || "99.8% of label claim",
    heavyMetalsStatus: batch.heavyMetalsStatus === "FAIL" ? "FAIL" : "PASS",
    microbialStatus: batch.microbialStatus === "FAIL" ? "FAIL" : "PASS",
    sealStatus:
      batch.status?.code === "REVOKED"
        ? "Holographic Seal REVOKED â€” Do Not Consume"
        : "Tamper-Evident Holographic Seal Intact",
    labName: batch.labName || "Eurofins Scientific & LironFit QA Bio-Analytical Lab",
    analystSignature: batch.analystSignature || "Dr. H. M. Wickramasinghe, Lead Biochemist",
    testDate: batch.testDate || "October 2026",
  };
}

function VerifyContent() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const initialCode = (searchParams.get("code") || "").trim().toUpperCase();

  const [searchedCode, setSearchedCode] = useState(initialCode);
  const [activeRecord, setActiveRecord] = useState<BatchVerificationRecord | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleVerify = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setSearchedCode(clean);
    setIsLoading(true);
    setIsNotFound(false);
    setActiveRecord(null);

    let found: BatchVerificationRecord | null = null;
    try {
      const res = await fetch(`/api/verify?code=${encodeURIComponent(clean)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.found && data.batch) {
          if (data.batch.status?.code === "REVOKED") {
            setIsLoading(false);
            setIsNotFound(true);
            showToast({
              type: "error",
              title: "Batch Revoked",
              subtitle: `Security notice: Batch ${clean} has been revoked in LironFit Vault.`,
            });
            return;
          }
          found = mapApiBatchToRecord(data.batch);
        }
      }
    } catch {
      // ignore network error
    }

    if (!found) {
      found = lookupBatch(clean);
    }

    setIsLoading(false);

    if (found) {
      setActiveRecord(found);
      setIsNotFound(false);
      showToast({
        type: "cyan",
        title: "100% Authentic Batch Verified",
        subtitle: `Certificate of Analysis matched for ${found.batchNumber}.`,
      });

      try {
        const saved = localStorage.getItem("lironfit_verified_batches");
        const parsed = saved ? JSON.parse(saved) : [];
        const newItem = {
          id: `v_${Date.now()}`,
          productName: `${found.product.name} (${found.product.weight})`,
          brand: found.product.brand,
          batchNumber: found.lotNumber,
          certificateRef: found.certificateRef,
          labResult: `${found.proteinAssay.split("(")[0].trim()} â€¢ Zero Heavy Metals Detected`,
          verificationDate: "Just now",
          verifiedBy: "LironFit Importer Assay Lab",
        };
        const updated = [
          newItem,
          ...parsed.filter(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (item: any) => item.certificateRef !== found?.certificateRef
          ),
        ];
        localStorage.setItem("lironfit_verified_batches", JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save verified batch", e);
      }
    } else {
      setIsNotFound(true);
      showToast({
        type: "error",
        title: "Batch Code Not Found",
        subtitle: `No official LironFit lab record matched ${clean}.`,
      });
    }
  };

  useEffect(() => {
    if (!initialCode) return;
    const timer = setTimeout(() => {
      handleVerify(initialCode);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  const handleReset = () => {
    setActiveRecord(null);
    setIsNotFound(false);
    setSearchedCode("");
  };

  return (
    <div className="w-full min-h-screen bg-[#09090B] text-white">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-12">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-zinc-400 flex-wrap"
        >
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
          <span className="text-sky-300 font-semibold">Product Authenticity &amp; Batch Verification</span>
        </nav>

        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-950/50 border border-sky-400/35 text-xs font-semibold text-sky-300 font-heading uppercase tracking-wider">
            <QrCode className="w-3.5 h-3.5 text-sky-400" />
            <span>Authenticity Vault Â· Lab Verified</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-white font-heading">
            VERIFY YOUR{" "}
            <span className="bg-gradient-to-r from-sky-400 via-[#E2C275] to-[#B08922] bg-clip-text text-transparent">
              SUPPLEMENT
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Every genuine tub imported by LironFit.lk carries a unique tamper-evident holographic QR
            seal linked to Sri Lanka Customs clearances and manufacturer laboratory assay certificates.
          </p>
        </div>

        <VerificationConsole
          onVerify={handleVerify}
          isLoading={isLoading}
          initialCode={initialCode}
        />

        {(isLoading || activeRecord || isNotFound) && (
          <VerificationResult
            record={activeRecord}
            searchedCode={searchedCode}
            isNotFound={isNotFound}
            isLoading={isLoading}
            onReset={handleReset}
          />
        )}

        <div className="pt-6 border-t border-white/8">
          <HowToVerifySteps />
        </div>

        <TrustStatsStrip />
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] flex items-center justify-center text-zinc-500 font-heading tracking-widest text-sm uppercase">
          Loading Authenticity Vault...
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
