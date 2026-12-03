import React, { Suspense } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { MOCK_PRODUCTS, Product, ProductCategory, FitnessGoal } from "@/data/mockProducts";
import { prisma } from "@/lib/prisma";
import { parseJsonValue } from "@/lib/statusHelpers";
import ProductGallery from "@/components/product/ProductGallery";
import ProductInfo from "@/components/product/ProductInfo";
import ProductTabs from "@/components/product/ProductTabs";
import RelatedProducts from "@/components/product/RelatedProducts";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
};

async function findProductBySlug(slug: string): Promise<Product | null> {
  try {
    const dbProd = await prisma.product.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      include: { category: true, brand: true, status: true },
    });
    if (dbProd) {
      return {
        id: dbProd.id,
        slug: dbProd.slug,
        name: dbProd.name,
        brand: dbProd.brand.name,
        category: dbProd.category.name as ProductCategory,
        goal: dbProd.trainingGoal as FitnessGoal,
        price: dbProd.cashPrice,
        originalPrice: dbProd.originalPrice ?? undefined,
        weight: dbProd.weight,
        weightOrServings: `${dbProd.weight} (${dbProd.servings} Servings)`,
        flavors: parseJsonValue<string[]>(dbProd.flavors, ["Unflavored"]),
        inStock: dbProd.stock > 0,
        verifiedBatch: true,
        isVerified: true,
        rating: 4.9,
        reviewsCount: 120,
        badge: (dbProd.highlightTag as Product["badge"]) ?? undefined,
        image: dbProd.coverImage || "/images/products/gold-standard-isolate.png",
      };
    }
  } catch {
    // fallback to MOCK_PRODUCTS if DB unavailable during build
  }

  return MOCK_PRODUCTS.find((p) => p.slug === slug || p.id === slug) || null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProductBySlug(slug);

  if (!product) {
    return { title: "Product Not Found | AuraFit.lk" };
  }

  return {
    title: `${product.name} | AuraFit.lk`,
    description: `Buy authentic ${product.name} by ${product.brand} in Sri Lanka. 100% genuine with laboratory QR batch verification. Islandwide express courier delivery.`,
  };
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await findProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-16 items-start">
        <div className="lg:col-span-6 max-w-[540px] mx-auto w-full lg:sticky lg:top-28 lg:self-start">
          <ProductGallery product={product} />
        </div>

        <div className="lg:col-span-6 w-full">
          <ProductInfo product={product} />
        </div>
      </div>

      <ProductTabs product={product} />
      <RelatedProducts currentProduct={product} />
    </div>
  );
}

export default function ProductDetailPage({ params }: Props) {
  return (
    <div className="w-full min-h-screen bg-[#09090B] text-white">
      <Suspense
        fallback={
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-xs text-zinc-500 uppercase tracking-widest animate-pulse">
            Loading Supplement Details...
          </div>
        }
      >
        <ProductDetailContent params={params} />
      </Suspense>
    </div>
  );
}
