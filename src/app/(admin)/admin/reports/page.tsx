"use client";

import React, { useState, useMemo } from "react";
import {
  BarChart3,
  Printer,
  Download,
  Calendar,
  TrendingUp,
  DollarSign,
  Package,
  Award,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { formatLKR } from "@/lib/pricing";

type ReportType =
  | "SALES & PROFIT SUMMARY"
  | "INVENTORY VALUATION"
  | "COACH & PROMO LEDGER"
  | "PAYMENT CHANNELS";

type ReportDatePreset =
  | "ALL TIME"
  | "TODAY"
  | "LAST 7 DAYS"
  | "THIS MONTH"
  | "CUSTOM RANGE";

const REF_NOW_MS = Date.parse("2026-11-29T23:59:59");
const REF_TODAY_START_MS = Date.parse("2026-11-29T00:00:00");
const REF_7D_START_MS = REF_TODAY_START_MS - 6 * 86400 * 1000;
const REF_MONTH_START_MS = Date.parse("2026-11-01T00:00:00");

export default function AdminReportsPage() {
  const { orders, products, coaches, promoCodes, cashbackPayouts } = useAdmin();

  const [reportType, setReportType] = useState<ReportType>(
    "SALES & PROFIT SUMMARY"
  );
  const [datePreset, setDatePreset] = useState<ReportDatePreset>("ALL TIME");
  const [customFrom, setCustomFrom] = useState("2026-11-24");
  const [customTo, setCustomTo] = useState("2026-11-29");

  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => o.status !== "Cancelled")
      .filter((o) => {
        if (datePreset === "ALL TIME") return true;
        const ts = o.timestampIso
          ? Date.parse(o.timestampIso)
          : Date.parse(o.date);
        if (Number.isNaN(ts)) return true;
        if (datePreset === "TODAY")
          return ts >= REF_TODAY_START_MS && ts <= REF_NOW_MS;
        if (datePreset === "LAST 7 DAYS")
          return ts >= REF_7D_START_MS && ts <= REF_NOW_MS;
        if (datePreset === "THIS MONTH")
          return ts >= REF_MONTH_START_MS && ts <= REF_NOW_MS;
        if (datePreset === "CUSTOM RANGE") {
          const f = Date.parse(`${customFrom}T00:00:00`);
          const t = Date.parse(`${customTo}T23:59:59`);
          if (!Number.isNaN(f) && !Number.isNaN(t)) return ts >= f && ts <= t;
        }
        return true;
      });
  }, [orders, datePreset, customFrom, customTo]);

  // Financial Metrics
  const financials = useMemo(() => {
    const grossRevenue = filteredOrders.reduce((s, o) => s + o.total, 0);
    const totalCogs = filteredOrders.reduce((s, o) => {
      if (typeof o.costOfGoods === "number") return s + o.costOfGoods;
      return (
        s +
        o.items.reduce(
          (acc, it) =>
            acc + Math.round((it.price * 0.72) / 100) * 100 * it.quantity,
          0
        )
      );
    }, 0);
    const discountsAndCashbacks = filteredOrders.reduce(
      (s, o) => s + (o.discountAmount || 0) + (o.cashbackAmount || 0),
      0
    );
    const netProfit = grossRevenue - totalCogs - discountsAndCashbacks;
    const netMargin =
      grossRevenue > 0
        ? Math.round((netProfit / grossRevenue) * 1000) / 10
        : 0;
    return {
      grossRevenue,
      totalCogs,
      discountsAndCashbacks,
      netProfit,
      netMargin,
    };
  }, [filteredOrders]);

  // Visual Breakdowns
  const topSupplements = useMemo(() => {
    const map: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      o.items.forEach((it) => {
        map[it.name] = (map[it.name] || 0) + it.price * it.quantity;
      });
    });
    const list = Object.entries(map)
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 4);
    const max = Math.max(1, ...list.map((i) => i.revenue));
    return list.map((i) => ({ ...i, pct: Math.round((i.revenue / max) * 100) }));
  }, [filteredOrders]);

  const channelBreakdown = useMemo(() => {
    const channels: ("Card" | "KOKO 3x" | "Bank Transfer" | "COD")[] = [
      "Card",
      "KOKO 3x",
      "Bank Transfer",
      "COD",
    ];
    const list = channels.map((ch) => {
      const matching = filteredOrders.filter(
        (o) => (o.paymentChannel || o.paymentMethod) === ch
      );
      const rev = matching.reduce((s, o) => s + o.total, 0);
      return { channel: ch, count: matching.length, revenue: rev };
    });
    const max = Math.max(1, ...list.map((i) => i.revenue));
    return list.map((i) => ({ ...i, pct: Math.round((i.revenue / max) * 100) }));
  }, [filteredOrders]);

  const coachPerformance = useMemo(() => {
    const list = promoCodes.map((promo) => {
      const coach = coaches.find((c) => c.id === promo.coachId);
      const matching = filteredOrders.filter(
        (o) =>
          o.promoCodeId === promo.id ||
          o.promoCode?.toUpperCase() === promo.code.toUpperCase()
      );
      const sales = matching.reduce((s, o) => s + o.total, 0);
      const earned = matching.reduce((s, o) => s + (o.cashbackAmount || 0), 0);
      const paid = cashbackPayouts
        .filter((p) => p.promoCodeId === promo.id)
        .reduce((s, p) => s + p.amountLkr, 0);
      return {
        code: promo.code,
        coachName: coach?.name || promo.code,
        uses: matching.length,
        sales,
        earned,
        paid,
        pending: Math.max(0, earned - paid),
      };
    });
    const max = Math.max(1, ...list.map((c) => c.sales));
    return list.map((c) => ({ ...c, pct: Math.round((c.sales / max) * 100) }));
  }, [promoCodes, coaches, filteredOrders, cashbackPayouts]);

  // Inventory Valuation
  const inventoryStats = useMemo(() => {
    const totalUnits = products.reduce((s, p) => s + p.stockCount, 0);
    const retailVal = products.reduce((s, p) => s + p.price * p.stockCount, 0);
    const costVal = products.reduce(
      (s, p) => s + (p.costPrice || 0) * p.stockCount,
      0
    );
    return {
      totalUnits,
      retailVal,
      costVal,
      estProfit: retailVal - costVal,
    };
  }, [products]);

  // Export CSV
  const handleExportCsv = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];

    if (reportType === "SALES & PROFIT SUMMARY") {
      headers = ["Order ID", "Date", "Customer", "Channel", "Revenue (LKR)", "COGS (LKR)", "Disc & CB (LKR)", "Net Profit (LKR)"];
      rows = filteredOrders.map((o) => {
        const cogs =
          o.costOfGoods ??
          o.items.reduce(
            (s, it) =>
              s + Math.round((it.price * 0.72) / 100) * 100 * it.quantity,
            0
          );
        const ded = (o.discountAmount || 0) + (o.cashbackAmount || 0);
        return [
          o.id,
          o.date,
          o.customerName,
          o.paymentChannel || o.paymentMethod,
          o.total,
          cogs,
          ded,
          o.total - cogs - ded,
        ];
      });
    } else if (reportType === "INVENTORY VALUATION") {
      headers = ["SKU", "Supplement", "Brand", "Stock Units", "Unit Cost (LKR)", "Unit Sell (LKR)", "Stock Retail Value (LKR)"];
      rows = products.map((p) => [
        p.batchCode || p.id,
        p.name,
        p.brand,
        p.stockCount,
        p.costPrice || 0,
        p.price,
        p.price * p.stockCount,
      ]);
    } else if (reportType === "COACH & PROMO LEDGER") {
      headers = ["Promo Code", "Coach / Seller", "Uses", "Sales (LKR)", "Earned (LKR)", "Paid (LKR)", "Pending (LKR)"];
      rows = coachPerformance.map((c) => [
        c.code,
        c.coachName,
        c.uses,
        c.sales,
        c.earned,
        c.paid,
        c.pending,
      ]);
    } else {
      headers = ["Payment Channel", "Orders", "Revenue (LKR)"];
      rows = channelBreakdown.map((ch) => [ch.channel, ch.count, ch.revenue]);
    }

    const csvContent = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lironfit-${reportType.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="-m-4 sm:-m-6 lg:-m-8 h-[calc(100vh-4rem)] flex flex-col overflow-hidden px-4 sm:px-6 py-4 gap-4 bg-[#09090B]">
      {/* Fixed Top Command Deck */}
      <div className="shrink-0 rounded-xl border border-white/[0.08] bg-[#0e0e12] overflow-hidden">
        {/* Report Type Tabs */}
        <div className="px-4 py-3 bg-[#131318] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                "SALES & PROFIT SUMMARY",
                "INVENTORY VALUATION",
                "COACH & PROMO LEDGER",
                "PAYMENT CHANNELS",
              ] as ReportType[]
            ).map((rt) => (
              <button
                key={rt}
                type="button"
                onClick={() => setReportType(rt)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider cursor-pointer ${
                  reportType === rt ? "btn-lironfit-gold" : "btn-lironfit-dark"
                }`}
              >
                {rt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-lg text-[11px] font-bold uppercase btn-lironfit-dark inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>PRINT REPORT</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-1.5 rounded-lg text-[11px] font-bold uppercase btn-lironfit-gold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>EXPORT CSV</span>
            </button>
          </div>
        </div>

        {/* Date Range Filter Bar */}
        <div className="px-4 py-2.5 bg-[#0e0e12] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mr-1">
              <Calendar className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Period:</span>
            </span>
            {(
              [
                "ALL TIME",
                "TODAY",
                "LAST 7 DAYS",
                "THIS MONTH",
                "CUSTOM RANGE",
              ] as ReportDatePreset[]
            ).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setDatePreset(p)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase cursor-pointer ${
                  datePreset === p
                    ? "bg-[#d4af37] text-[#09090B]"
                    : "bg-[#16161C] border border-white/10 text-zinc-400 hover:text-white"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {datePreset === "CUSTOM RANGE" && (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-[#16161C] border border-white/15 font-mono text-xs text-white [color-scheme:dark]"
              />
              <span className="text-zinc-500">â†’</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-[#16161C] border border-white/15 font-mono text-xs text-white [color-scheme:dark]"
              />
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Report Canvas */}
      <div
        id="printable-report"
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto space-y-5 pr-1 scrollbar-thin"
      >
        {/* Executive KPI Summary Row */}
        {reportType === "INVENTORY VALUATION" ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08]">
              <span className="text-[10px] font-bold uppercase text-zinc-400 flex items-center justify-between">
                <span>RETAIL STOCK VALUE</span>
                <DollarSign className="w-3.5 h-3.5 text-[#d4af37]" />
              </span>
              <p className="text-xl font-black font-heading text-white mt-1">
                {formatLKR(inventoryStats.retailVal, false)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08]">
              <span className="text-[10px] font-bold uppercase text-zinc-400 flex items-center justify-between">
                <span>INVENTORY COST (COGS)</span>
                <Package className="w-3.5 h-3.5 text-[#38BDF8]" />
              </span>
              <p className="text-xl font-black font-heading text-zinc-200 mt-1">
                {formatLKR(inventoryStats.costVal, false)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0e0e12] border border-emerald-500/30">
              <span className="text-[10px] font-bold uppercase text-emerald-300 flex items-center justify-between">
                <span>EST. STOCK PROFIT</span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              </span>
              <p className="text-xl font-black font-heading text-emerald-400 mt-1">
                +{formatLKR(inventoryStats.estProfit, false)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08]">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                TOTAL WAREHOUSE UNITS
              </span>
              <p className="text-xl font-black font-heading text-white mt-1">
                {inventoryStats.totalUnits.toLocaleString()}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08]">
              <span className="text-[10px] font-bold uppercase text-zinc-400 flex items-center justify-between">
                <span>GROSS REVENUE</span>
                <DollarSign className="w-3.5 h-3.5 text-[#d4af37]" />
              </span>
              <p className="text-xl font-black font-heading text-white mt-1">
                {formatLKR(financials.grossRevenue, false)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08]">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                TOTAL COGS
              </span>
              <p className="text-xl font-black font-heading text-zinc-200 mt-1">
                {formatLKR(financials.totalCogs, false)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08]">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                CASHBACKS &amp; DISCOUNTS
              </span>
              <p className="text-xl font-black font-heading text-amber-300 mt-1">
                -{formatLKR(financials.discountsAndCashbacks, false)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0e0e12] border border-emerald-500/30">
              <span className="text-[10px] font-bold uppercase text-emerald-300 flex items-center justify-between">
                <span>NET PROFIT ({financials.netMargin}%)</span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              </span>
              <p className="text-xl font-black font-heading text-emerald-400 mt-1">
                +{formatLKR(financials.netProfit, false)}
              </p>
            </div>
          </div>
        )}

        {/* Visual Breakdown Bars */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Top Selling Supplements */}
          <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
              <BarChart3 className="w-4 h-4 text-[#d4af37]" />
              <span>Top Selling Supplements</span>
            </div>
            <div className="space-y-2.5">
              {topSupplements.map((item) => (
                <div key={item.name} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-300 truncate pr-2">
                      {item.name}
                    </span>
                    <span className="font-mono font-bold text-[#d4af37] shrink-0">
                      {formatLKR(item.revenue, false)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#16161C] overflow-hidden">
                    <div
                      style={{ width: `${item.pct}%` }}
                      className="h-full bg-gradient-to-r from-[#d4af37] to-[#E2C275] rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue Split by Payment Channel */}
          <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
              <DollarSign className="w-4 h-4 text-[#38BDF8]" />
              <span>Revenue by Payment Channel</span>
            </div>
            <div className="space-y-2.5">
              {channelBreakdown.map((ch) => (
                <div key={ch.channel} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-300">
                      {ch.channel} ({ch.count})
                    </span>
                    <span className="font-mono font-bold text-white">
                      {formatLKR(ch.revenue, false)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#16161C] overflow-hidden">
                    <div
                      style={{ width: `${ch.pct}%` }}
                      className="h-full bg-gradient-to-r from-[#38BDF8] to-[#818CF8] rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Performing Coaches */}
          <div className="p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
              <Award className="w-4 h-4 text-emerald-400" />
              <span>Top Performing Coaches</span>
            </div>
            <div className="space-y-2.5">
              {coachPerformance.map((c) => (
                <div key={c.code} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-300 truncate pr-2">
                      {c.coachName} ({c.code})
                    </span>
                    <span className="font-mono font-bold text-emerald-400 shrink-0">
                      {formatLKR(c.sales, false)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#16161C] overflow-hidden">
                    <div
                      style={{ width: `${c.pct}%` }}
                      className="h-full bg-gradient-to-r from-emerald-400 to-[#d4af37] rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detailed Report Data Table */}
        <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] overflow-hidden">
          <div className="px-5 py-3.5 bg-[#131318] border-b border-white/[0.08] flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white font-heading">
              {reportType}
            </h3>
            <span className="text-[11px] font-mono text-zinc-400">
              Period: {datePreset}
            </span>
          </div>

          <div className="overflow-x-auto">
            {reportType === "SALES & PROFIT SUMMARY" && (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0B0B0F] text-[10px] font-bold uppercase text-zinc-400">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Channel</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    <th className="py-3 px-4 text-right">COGS</th>
                    <th className="py-3 px-4 text-right">Disc. / CB</th>
                    <th className="py-3 px-4 text-right">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredOrders.map((o) => {
                    const cogs =
                      o.costOfGoods ??
                      o.items.reduce(
                        (s, it) =>
                          s +
                          Math.round((it.price * 0.72) / 100) *
                            100 *
                            it.quantity,
                        0
                      );
                    const ded =
                      (o.discountAmount || 0) + (o.cashbackAmount || 0);
                    const np = o.total - cogs - ded;
                    return (
                      <tr key={o.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono font-bold text-white">
                          {o.id}
                        </td>
                        <td className="py-3 px-4 text-zinc-400">{o.date}</td>
                        <td className="py-3 px-4 text-zinc-200">
                          {o.customerName}
                        </td>
                        <td className="py-3 px-4 text-[#d4af37]">
                          {o.paymentChannel || o.paymentMethod}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-white">
                          {formatLKR(o.total, false)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-zinc-400">
                          {formatLKR(cogs, false)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-amber-300">
                          -{formatLKR(ded, false)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                          +{formatLKR(np, false)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#d4af37]/40 bg-[#131318] font-mono font-black text-white">
                    <td colSpan={4} className="py-3.5 px-4 uppercase text-xs">
                      TOTALS ({filteredOrders.length} Orders)
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {formatLKR(financials.grossRevenue, false)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-zinc-300">
                      {formatLKR(financials.totalCogs, false)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-amber-300">
                      -{formatLKR(financials.discountsAndCashbacks, false)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-emerald-400">
                      +{formatLKR(financials.netProfit, false)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}

            {reportType === "INVENTORY VALUATION" && (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0B0B0F] text-[10px] font-bold uppercase text-zinc-400">
                    <th className="py-3 px-4">Supplement</th>
                    <th className="py-3 px-4">Brand</th>
                    <th className="py-3 px-4 text-right">Stock</th>
                    <th className="py-3 px-4 text-right">Unit Cost</th>
                    <th className="py-3 px-4 text-right">Unit Sell</th>
                    <th className="py-3 px-4 text-right">Stock Retail Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-bold text-white">
                        {p.name}
                      </td>
                      <td className="py-3 px-4 text-[#d4af37]">{p.brand}</td>
                      <td className="py-3 px-4 text-right font-mono text-white">
                        {p.stockCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-zinc-400">
                        {formatLKR(p.costPrice || 0, false)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-white">
                        {formatLKR(p.price, false)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                        {formatLKR(p.price * p.stockCount, false)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#d4af37]/40 bg-[#131318] font-mono font-black text-white">
                    <td colSpan={2} className="py-3.5 px-4 uppercase text-xs">
                      TOTAL INVENTORY VALUATION
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {inventoryStats.totalUnits}
                    </td>
                    <td className="py-3.5 px-4 text-right text-zinc-300">
                      {formatLKR(inventoryStats.costVal, false)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-emerald-400">
                      +{formatLKR(inventoryStats.estProfit, false)}
                    </td>
                    <td className="py-3.5 px-4 text-right text-[#d4af37]">
                      {formatLKR(inventoryStats.retailVal, false)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}

            {reportType === "COACH & PROMO LEDGER" && (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0B0B0F] text-[10px] font-bold uppercase text-zinc-400">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Coach / Seller</th>
                    <th className="py-3 px-4 text-right">Uses</th>
                    <th className="py-3 px-4 text-right">Sales (LKR)</th>
                    <th className="py-3 px-4 text-right">Earned</th>
                    <th className="py-3 px-4 text-right">Paid</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {coachPerformance.map((c) => (
                    <tr key={c.code} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-mono font-bold text-[#d4af37]">
                        {c.code}
                      </td>
                      <td className="py-3 px-4 text-white">{c.coachName}</td>
                      <td className="py-3 px-4 text-right font-mono text-white">
                        {c.uses}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-white">
                        {formatLKR(c.sales, false)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#d4af37]">
                        {formatLKR(c.earned, false)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-400">
                        {formatLKR(c.paid, false)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-amber-300">
                        {formatLKR(c.pending, false)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === "PAYMENT CHANNELS" && (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0B0B0F] text-[10px] font-bold uppercase text-zinc-400">
                    <th className="py-3 px-4">Payment Channel</th>
                    <th className="py-3 px-4 text-right">Orders Count</th>
                    <th className="py-3 px-4 text-right">Share (%)</th>
                    <th className="py-3 px-4 text-right">Total Revenue (LKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {channelBreakdown.map((ch) => (
                    <tr key={ch.channel} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-bold text-white">
                        {ch.channel}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-white">
                        {ch.count}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-zinc-400">
                        {financials.grossRevenue > 0
                          ? Math.round(
                              (ch.revenue / financials.grossRevenue) * 100
                            )
                          : 0}
                        %
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#d4af37]">
                        {formatLKR(ch.revenue, false)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
