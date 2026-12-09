"use client";

import React, { createContext, useCallback, useContext, useRef } from "react";

interface CacheEntry<T = unknown> {
  data: T;
  fetchedAt: number;
}

interface AdminCacheContextType {
  getCached: <T>(key: string) => T | null;
  getCacheAgeMs: (key: string) => number | null;
  setCached: <T>(key: string, data: T) => void;
  invalidateCache: (prefix?: string) => void;
}

const AdminCacheContext = createContext<AdminCacheContextType | undefined>(
  undefined
);

export function AdminCacheProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const cacheRef = useRef<Map<string, CacheEntry>>(new Map());

  const getCached = useCallback(<T,>(key: string): T | null => {
    const entry = cacheRef.current.get(key);
    return entry ? (entry.data as T) : null;
  }, []);

  const getCacheAgeMs = useCallback((key: string): number | null => {
    const entry = cacheRef.current.get(key);
    if (!entry) return null;
    return Date.now() - entry.fetchedAt;
  }, []);

  const setCached = useCallback(<T,>(key: string, data: T) => {
    cacheRef.current.set(key, {
      data,
      fetchedAt: Date.now(),
    });
  }, []);

  const invalidateCache = useCallback((prefix?: string) => {
    if (!prefix) {
      cacheRef.current.clear();
      return;
    }
    for (const key of Array.from(cacheRef.current.keys())) {
      if (key.startsWith(prefix)) {
        cacheRef.current.delete(key);
      }
    }
  }, []);

  return (
    <AdminCacheContext.Provider
      value={{ getCached, getCacheAgeMs, setCached, invalidateCache }}
    >
      {children}
    </AdminCacheContext.Provider>
  );
}

export function useAdminCache() {
  const ctx = useContext(AdminCacheContext);
  if (!ctx) {
    throw new Error("useAdminCache must be used within AdminCacheProvider");
  }
  return ctx;
}
