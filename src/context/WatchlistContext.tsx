"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Product } from "@/data/mockProducts";
import { useToast } from "./ToastContext";

interface WatchlistContextType {
  watchlist: Product[];
  watchlistCount: number;
  isHydrated: boolean;
  isInWatchlist: (id: string) => boolean;
  toggleWatchlist: (product: Product) => void;
  removeFromWatchlist: (id: string) => void;
  clearWatchlist: () => void;
  isWatchlistOpen: boolean;
  openWatchlist: () => void;
  closeWatchlist: () => void;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);
const WATCHLIST_STORAGE_KEY = "lironfit_watchlist";

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [watchlist, setWatchlist] = useState<Product[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false);

  // Hydrate strictly from MySQL (/api/profile/watchlist) for the signed-in user
  useEffect(() => {
    let alive = true;
    async function hydrate() {
      try {
        const res = await fetch("/api/profile/watchlist", { cache: "no-store" });
        if (res.ok && alive) {
          const rows = await res.json();
          if (Array.isArray(rows)) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const mapped: Product[] = rows.map((w: any) => ({
              id: w.product.id,
              slug: w.product.slug,
              name: w.product.name,
              brand: w.product.brand?.name || "",
              category: w.product.category?.name || "Whey Protein",
              goal: w.product.trainingGoal || "Muscle Gain",
              price: w.product.cashPrice,
              originalPrice: w.product.originalPrice ?? undefined,
              weight: w.product.weight,
              weightOrServings: `${w.product.weight} (${w.product.servings} Servings)`,
              flavors: Array.isArray(w.product.flavors) ? w.product.flavors : [],
              inStock: w.product.stock > 0,
              verifiedBatch: true,
              rating: 4.9,
              reviewsCount: 18,
              badge: w.product.highlightTag ?? undefined,
              image: w.product.coverImage || "/images/products/gold-standard-isolate.png",
            }));
            setWatchlist(mapped);
            setIsHydrated(true);
            return;
          }
        }
      } catch {
        // ignore network errors
      }

      if (alive) {
        setWatchlist([]);
        setIsHydrated(true);
      }
    }
    hydrate();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(watchlist));
    } catch {
      // ignore
    }
  }, [watchlist, isHydrated]);

  const openWatchlist = useCallback(() => setIsWatchlistOpen(true), []);
  const closeWatchlist = useCallback(() => setIsWatchlistOpen(false), []);

  const isInWatchlist = useCallback(
    (id: string) => isHydrated && watchlist.some((item) => item.id === id),
    [watchlist, isHydrated]
  );

  const toggleWatchlist = useCallback(
    (product: Product) => {
      const exists = watchlist.some((item) => item.id === product.id);
      if (exists) {
        setWatchlist((prev) => prev.filter((item) => item.id !== product.id));
        showToast({
          type: "gold",
          title: "Removed from Watchlist",
          subtitle: `${product.name} removed.`,
        });
      } else {
        setWatchlist((prev) => [product, ...prev]);
        showToast({
          type: "gold",
          title: "Saved to Watchlist",
          subtitle: `${product.name} added to your saved stack.`,
          actionLabel: "VIEW WATCHLIST â†’",
          onAction: () => setIsWatchlistOpen(true),
        });
      }

      fetch("/api/profile/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      }).catch(() => {});
    },
    [watchlist, showToast]
  );

  const removeFromWatchlist = useCallback(
    (id: string) => {
      const target = watchlist.find((item) => item.id === id);
      setWatchlist((prev) => prev.filter((item) => item.id !== id));
      if (target) {
        showToast({
          type: "gold",
          title: "Removed from Watchlist",
          subtitle: `${target.name} removed.`,
        });
      }
      fetch(`/api/profile/watchlist?productId=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => {});
    },
    [watchlist, showToast]
  );

  const clearWatchlist = useCallback(() => {
    setWatchlist([]);
    showToast({
      type: "gold",
      title: "Watchlist Cleared",
      subtitle: "All saved supplements have been removed.",
    });
    fetch("/api/profile/watchlist", { method: "DELETE" }).catch(() => {});
  }, [showToast]);

  return (
    <WatchlistContext.Provider
      value={{
        watchlist,
        watchlistCount: isHydrated ? watchlist.length : 0,
        isHydrated,
        isInWatchlist,
        toggleWatchlist,
        removeFromWatchlist,
        clearWatchlist,
        isWatchlistOpen,
        openWatchlist,
        closeWatchlist,
      }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const context = useContext(WatchlistContext);
  if (!context) {
    throw new Error("useWatchlist must be used within a WatchlistProvider");
  }
  return context;
}
