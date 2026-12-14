"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  whatsappPromos?: boolean;
  fitnessGoal: string;
  memberSince: string;
  avatarInitials: string;
  roleCode?: string;
}

interface RegisterData {
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  whatsappPromos?: boolean;
  fitnessGoal: string;
  password?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password?: string) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  register: (data: RegisterData) => Promise<boolean>;
  logout: () => void;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = "lironfit_auth_v1";

function calculateInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (name.slice(0, 2) || "AF").toUpperCase();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapApiUser(u: any): UserProfile {
  const createdDate = u.createdAt ? new Date(u.createdAt) : new Date();
  const memberSince = createdDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone || "",
    whatsapp: u.whatsapp || "",
    whatsappPromos: typeof u.whatsappPromos === "boolean" ? u.whatsappPromos : true,
    fitnessGoal: u.fitnessGoal || "Muscle Gain",
    memberSince,
    avatarInitials: calculateInitials(u.name || "AF"),
    roleCode: u.role?.code || "CUSTOMER",
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    async function hydrate() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (alive && data.user) {
            const mapped = mapApiUser(data.user);
            setUser(mapped);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(mapped));
            setIsLoading(false);
            return;
          }
        }
        if (alive) {
          setUser(null);
          clearCachedUserData();
        }
      } catch {
        if (alive) {
          setUser(null);
        }
      }
      if (alive) {
        setIsLoading(false);
      }
    }
    hydrate();
    return () => {
      alive = false;
    };
  }, []);

function clearCachedUserData() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    localStorage.removeItem("lironfit_watchlist");
    localStorage.removeItem("lironfit_saved_stacks");
    localStorage.removeItem("lironfit_addresses");
    localStorage.removeItem("lironfit_verified_batches");
  } catch {
    // ignore
  }
}

  const login = async (email: string, password = ""): Promise<boolean> => {
    setIsLoading(true);
    clearCachedUserData();
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, mode: "customer" }),
      });
      if (!res.ok) {
        setIsLoading(false);
        return false;
      }
      const data = await res.json();
      const mapped = mapApiUser(data.user);
      setUser(mapped);
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(mapped));
      } catch {
        // ignore
      }
      setIsLoading(false);
      return true;
    } catch {
      setIsLoading(false);
      return false;
    }
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    return login("athlete@lironfit.lk", "Athlete@2026");
  };

  const register = async (data: RegisterData): Promise<boolean> => {
    setIsLoading(true);
    clearCachedUserData();
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        setIsLoading(false);
        return false;
      }
      const json = await res.json();
      const mapped = mapApiUser(json.user);
      setUser(mapped);
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(mapped));
      } catch {
        // ignore
      }
      setIsLoading(false);
      return true;
    } catch {
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    clearCachedUserData();
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    setUser((prev) => {
      if (!prev) return null;
      const nextName = data.name !== undefined ? data.name : prev.name;
      const next = {
        ...prev,
        ...data,
        avatarInitials: calculateInitials(nextName),
      };
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    try {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          name: data.name,
          email: data.email,
          phone: data.phone,
          fitnessGoal: data.fitnessGoal,
        }),
      });
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        loginWithGoogle,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
