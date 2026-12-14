"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Truck,
  QrCode,
  MessageSquare,
  ExternalLink,
  LogOut,
  X,
  Boxes,
  Tags,
  Layers,
  TicketPercent,
  Users,
  CircleDollarSign,
  Flame,
  Receipt,
  BarChart3,
  Mail,
  Search,
  Settings,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";

interface AdminSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const ADMIN_NAV = [
  {
    name: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
    keywords: "dashboard home executive summary kpi",
  },
  {
    name: "Products & Stock",
    href: "/admin/products",
    icon: Package,
    keywords: "supplements catalog sku cost price profit",
  },
  {
    name: "Categories",
    href: "/admin/categories",
    icon: Layers,
    keywords: "category carousel homepage sort",
  },
  {
    name: "Categories & Brands",
    href: "/admin/categories-brands",
    icon: Tags,
    keywords: "brands marquee tags",
  },
  {
    name: "Inventory & Stock",
    href: "/admin/inventory",
    icon: Boxes,
    keywords: "stock audit warehouse restock low out",
  },
  {
    name: "Orders & Dispatch",
    href: "/admin/orders",
    icon: Truck,
    keywords: "courier waybill delivery packing",
  },
  {
    name: "Billing / POS",
    href: "/admin/billing",
    icon: Receipt,
    keywords: "pos receipt invoice print thermal walk-in",
  },
  {
    name: "Payments & Profit",
    href: "/admin/payments-profit",
    icon: CircleDollarSign,
    keywords: "profit cogs revenue cod koko card bank",
  },
  {
    name: "Reports",
    href: "/admin/reports",
    icon: BarChart3,
    keywords: "analytics export csv summary financial",
  },
  {
    name: "Promo & Affiliates",
    href: "/admin/promo-affiliates",
    icon: TicketPercent,
    keywords: "coach affiliate cashback payout promo code",
  },
  {
    name: "Offers & Deals",
    href: "/admin/offers",
    icon: Flame,
    keywords: "flash deals combo packs bundle countdown",
  },
  {
    name: "Promotions",
    href: "/admin/promotions",
    icon: Mail,
    keywords: "email blast campaign newsletter marketing",
  },
  {
    name: "QR Batch Vault",
    href: "/admin/batches",
    icon: QrCode,
    keywords: "authenticity coa verify lot",
  },
  {
    name: "Customers",
    href: "/admin/customers",
    icon: Users,
    keywords: "athletes vip buyers crm",
  },
  {
    name: "Customer Inquiries",
    href: "/admin/messages",
    icon: MessageSquare,
    keywords: "support tickets contact messages",
  },
  {
    name: "Settings",
    href: "/admin/settings",
    icon: Settings,
    keywords: "delivery fees courier bank koko store config system",
  },
  {
    name: "SMTP & Email",
    href: "/admin/settings?tab=smtp",
    icon: Mail,
    keywords: "smtp email otp mail server host password forgot",
  },
];

export default function AdminSidebar({
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { products, orders, messages, adminLogout } = useAdmin();
  const [menuQuery, setMenuQuery] = useState("");

  const lowStockCount = products.filter(
    (p) => p.stockCount <= (p.lowStockThreshold ?? 5)
  ).length;
  const pendingOrders = orders.filter((o) => o.status !== "Delivered").length;
  const openMessages = messages.filter((m) => !m.resolved).length;

  const filteredNav = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return ADMIN_NAV;
    return ADMIN_NAV.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [menuQuery]);

  const sidebarInner = (
    <div className="h-screen flex flex-col overflow-hidden bg-[#0E0E12] border-r border-white/10">
      {/* 1. Pinned Top Brand + Search */}
      <div className="shrink-0 p-4 pb-3 border-b border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-baseline font-heading tracking-wider">
              <span className="text-xl font-black text-white">LIRONFIT</span>
              <span className="text-xl font-black text-[#E2C275] ml-0.5">
                .LK
              </span>
            </div>
            <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#E2C275]/15 border border-[#E2C275]/35 text-[9px] font-bold uppercase tracking-widest text-[#E2C275]">
              ADMIN VAULT
            </span>
          </div>

          <button
            type="button"
            data-no-glint
            onClick={onCloseMobile}
            aria-label="Close admin sidebar"
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white bg-[#16161C] border border-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Sidebar Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500 pointer-events-none" />
          <input
            type="text"
            value={menuQuery}
            onChange={(e) => setMenuQuery(e.target.value)}
            placeholder="Search menu..."
            aria-label="Search admin menu"
            className="w-full bg-[#16161C] border border-white/10 focus:border-[#E2C275]/60 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors"
          />
          {menuQuery && (
            <button
              type="button"
              data-no-glint
              onClick={() => setMenuQuery("")}
              aria-label="Clear menu search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Independently Scrollable Navigation List */}
      <nav
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1 scrollbar-thin"
        aria-label="Admin Navigation"
      >
        {filteredNav.length === 0 ? (
          <div className="py-8 px-3 text-center text-xs text-zinc-500">
            No matching tab
          </div>
        ) : (
          filteredNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/admin/products"
                ? pathname.startsWith("/admin/products")
                : pathname === item.href;
            const badgeCount =
              item.href === "/admin/inventory"
                ? lowStockCount
                : item.href === "/admin/orders"
                ? pendingOrders
                : item.href === "/admin/messages"
                ? openMessages
                : 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all font-sans ${
                  isActive
                    ? "bg-gradient-to-r from-[#E2C275] to-[#C9A227] text-[#09090B] shadow-md"
                    : "text-zinc-300 hover:text-white hover:bg-white/[0.05]"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.name}</span>
                </div>

                {badgeCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                      isActive
                        ? "bg-[#09090B] text-white"
                        : "bg-[#16161C] text-[#E2C275] border border-[#E2C275]/30"
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })
        )}
      </nav>

      {/* 3. Pinned Bottom Actions */}
      <div className="shrink-0 p-4 border-t border-white/[0.08] space-y-2.5 bg-[#0E0E12]">
        <Link
          href="/"
          className="w-full py-2.5 px-3.5 rounded-xl text-xs font-semibold btn-lironfit-dark flex items-center justify-center gap-2"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#E2C275]" />
          <span>View Storefront</span>
        </Link>

        <button
          type="button"
          data-no-glint
          onClick={adminLogout}
          className="w-full py-2.5 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-red-400 hover:text-red-300 bg-red-950/20 hover:bg-red-950/35 border border-red-500/20 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarInner}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/80 cursor-pointer"
          />
          <aside className="relative z-10 w-72 max-w-[85%] h-full">
            {sidebarInner}
          </aside>
        </div>
      )}
    </>
  );
}
