"use client";

import React, { useState, useMemo, useCallback, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Copy,
  Check,
  LogOut,
  Wallet,
  CheckCircle2,
  TrendingUp,
  Percent,
  Trophy,
  MessageCircle,
  Banknote,
  X,
  Building2,
  Save,
  Download,
  Printer,
  Send,
  LifeBuoy,
  Lock,
  Eye,
  EyeOff,
  Edit3,
  LayoutDashboard,
  BookOpen,
  ShoppingBag,
  ShieldCheck,
  ExternalLink,
  QrCode,
  Users,
  BarChart3,
  Hash,
  ArrowRight,
  Menu,
  Sparkles,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { useToast } from "@/context/ToastContext";
import {
  PARTNER_DEMOS,
  PartnerProfile,
  PartnerReferralOrder,
  PartnerPayoutRecord,
} from "@/data/partnerPortalData";
import { formatLKR } from "@/lib/pricing";

type PartnerSubTab =
  | "OVERVIEW & PROMO KIT"
  | "CASHBACK LEDGER"
  | "REFERRAL ORDERS"
  | "PARTNER SUPPORT"
  | "PROFILE & SECURITY";

type LedgerFilter =
  | "ALL TRANSACTIONS"
  | "EARNINGS (+ CREDITS)"
  | "WITHDRAWALS (- PAYOUTS)";

type LedgerDatePreset = "ALL TIME" | "THIS MONTH" | "LAST 30 DAYS" | "CUSTOM RANGE";

const SUPPORT_TOPICS = [
  "Payout / Withdrawal Query",
  "Promo Code Change Request",
  "VIP Level / Sales Target",
  "Request Gym Posters / QR Standee",
] as const;

interface LedgerRow {
  id: string;
  date: string;
  ref: string;
  type: "ORDER COMMISSION" | "BANK PAYOUT";
  description: string;
  status: "Credited" | "Pending Delivery" | "Paid Out" | "Requested";
  amountSigned: number;
}

const NAV_ITEMS: {
  id: PartnerSubTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "OVERVIEW & PROMO KIT",
    label: "OVERVIEW & PROMO KIT",
    shortLabel: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "CASHBACK LEDGER",
    label: "CASHBACK LEDGER",
    shortLabel: "Ledger",
    icon: BookOpen,
  },
  {
    id: "REFERRAL ORDERS",
    label: "REFERRAL ORDERS",
    shortLabel: "Orders",
    icon: ShoppingBag,
  },
  {
    id: "PARTNER SUPPORT",
    label: "PARTNER SUPPORT",
    shortLabel: "Support",
    icon: LifeBuoy,
  },
  {
    id: "PROFILE & SECURITY",
    label: "PROFILE & SECURITY",
    shortLabel: "Profile",
    icon: ShieldCheck,
  },
];

/** Deterministic 11x11 QR-style visual matrix for the Gym Standee modal */
function PromoQrGraphic({ code }: { code: string }) {
  const cells = useMemo(() => {
    const seed = code
      .split("")
      .reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 42);
    const grid: boolean[] = [];
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 11; c++) {
        const isCornerFinder =
          (r < 3 && c < 3) || (r < 3 && c >= 8) || (r >= 8 && c < 3);
        const isCenter = r >= 4 && r <= 6 && c >= 4 && c <= 6;
        if (isCornerFinder) {
          grid.push(true);
        } else if (isCenter) {
          grid.push((r + c) % 2 === 0);
        } else {
          grid.push((seed + r * 31 + c * 13) % 5 < 3);
        }
      }
    }
    return grid;
  }, [code]);

  return (
    <div className="p-3 bg-white rounded-xl inline-block shadow-inner">
      <div className="grid grid-cols-11 gap-1 w-36 h-36">
        {cells.map((filled, idx) => (
          <div
            key={idx}
            className={`rounded-[1px] ${
              filled ? "bg-[#09090B]" : "bg-transparent"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function PartnerDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { messages, submitPartnerTicket } = useAdmin();
  const { showToast } = useToast();

  const demoParam = searchParams.get("demo");
  const demoKey = demoParam === "rohan" ? "rohan" : "kasun";
  const initialDataset = PARTNER_DEMOS[demoKey];

  const [profile, setProfile] = useState<PartnerProfile>(initialDataset.profile);
  const [orders, setOrders] = useState<PartnerReferralOrder[]>(initialDataset.orders);
  const [payouts, setPayouts] = useState<PartnerPayoutRecord[]>(
    initialDataset.payouts
  );
  const [activeTab, setActiveTab] = useState<PartnerSubTab>(
    "OVERVIEW & PROMO KIT"
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Cashback Ledger Filters
  const [ledgerFilter, setLedgerFilter] =
    useState<LedgerFilter>("ALL TRANSACTIONS");
  const [datePreset, setDatePreset] = useState<LedgerDatePreset>("ALL TIME");
  const [customFrom, setCustomFrom] = useState("2026-11-01");
  const [customTo, setCustomTo] = useState("2026-11-29");

  // Request Payout Modal
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState(
    String(initialDataset.profile.pendingPayableLkr)
  );

  // Partner Support Composer
  const [ticketTopic, setTicketTopic] = useState<string>(SUPPORT_TOPICS[0]);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>(
    {}
  );
  const [localFollowUps, setLocalFollowUps] = useState<
    Record<string, string[]>
  >({});

  // Profile & Bank Form
  const [bankName, setBankName] = useState(
    initialDataset.profile.bankDetails.bankName
  );
  const [accountHolder, setAccountHolder] = useState(
    initialDataset.profile.bankDetails.accountHolder
  );
  const [accountNumber, setAccountNumber] = useState(
    initialDataset.profile.bankDetails.accountNumber
  );
  const [branch, setBranch] = useState(
    initialDataset.profile.bankDetails.branch
  );
  const [phone, setPhone] = useState(initialDataset.profile.phone);
  const [gymName, setGymName] = useState(initialDataset.profile.gymName);

  // Password Change Form
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  // Hydrate Partner Portal from MySQL API
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const url = demoParam
          ? `/api/partner/dashboard?demo=${encodeURIComponent(demoParam)}`
          : "/api/partner/dashboard";
        const res = await fetch(url);
        if (!res.ok || !alive) return;
        const data = await res.json();
        const pt = data.partner;
        const promo = pt?.promoCodes?.[0];
        if (!pt) return;

        const cashbackType =
          promo?.cashbackType?.toUpperCase() === "FIXED_LKR" ? "fixed_lkr" : "percentage";
        const discountLabel =
          promo?.discountType?.toUpperCase() === "FIXED_LKR"
            ? `Rs. ${(promo?.discountValue || 0).toLocaleString()} OFF`
            : `${promo?.discountValue || 10}% OFF`;

        setProfile({
          id: pt.id,
          name: pt.name,
          gymName: pt.gymOrBusiness || "",
          email: pt.email,
          phone: pt.phone,
          promoCode: promo?.code || "COACH10",
          discountLabel,
          isLevelSystemEnabled: Boolean(pt.isLevelSystemEnabled),
          cashbackType,
          baseRate: promo?.cashbackValue ?? 5,
          currentLevel: pt.currentLevel || 1,
          activeCashbackRate: promo?.cashbackValue ?? 5,
          commissionTiers:
            Array.isArray(pt.commissionTiers) && pt.commissionTiers.length > 0
              ? pt.commissionTiers
              : [{ level: 1, salesTargetLkr: 0, cashbackValue: promo?.cashbackValue ?? 5 }],
          totalReferralSalesLkr: data.metrics?.totalReferralSalesLkr ?? 0,
          pendingPayableLkr: data.metrics?.pendingPayableLkr ?? 0,
          totalPaidOutLkr: data.metrics?.totalPaidOutLkr ?? 0,
          bankDetails: {
            bankName: pt.bankName || "",
            accountHolder: pt.accountName || "",
            accountNumber: pt.accountNumber || "",
            branch: pt.branch || "",
          },
        });
        setBankName(pt.bankName || "");
        setAccountHolder(pt.accountName || "");
        setAccountNumber(pt.accountNumber || "");
        setBranch(pt.branch || "");
        setPhone(pt.phone || "");
        setGymName(pt.gymOrBusiness || "");
        setPayoutAmount(String(data.metrics?.pendingPayableLkr ?? 0));

        if (Array.isArray(data.orders)) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          setOrders(data.orders.map((o: any) => ({
            orderId: o.orderNumber,
            date: new Date(o.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
            clientName: o.customerName,
            supplementsOrdered: (o.items || [])
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .map((it: any) => `${it.productName} Ã— ${it.quantity}`)
              .join(" + "),
            orderTotalLkr: o.totalAmount,
            orderStatus:
              o.orderStatus?.code === "DELIVERED"
                ? "Delivered"
                : o.orderStatus?.code === "IN_TRANSIT" || o.orderStatus?.code === "OUT_FOR_DELIVERY"
                ? "In Transit"
                : "Packing",
            cashbackLkr: o.cashbackEarned || 0,
            cashbackStatus:
              o.orderStatus?.code === "DELIVERED" ? "Credited" : "Pending Delivery",
          })));
        }

        if (Array.isArray(data.payouts)) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          setPayouts(data.payouts.map((py: any) => ({
            id: py.id,
            payoutRef: py.payoutRef || py.id.slice(0, 10),
            date: new Date(py.paidAt || py.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
            amountLkr: py.amount,
            bankTransferRef: py.referenceNo || `${pt.bankName || "Bank"} Transfer`,
            status: py.status?.code === "PAID" ? "PAID" : "PENDING APPROVAL",
          })));
        }
      } catch {
        // fallback to seed state
      }
    }
    load();
    return () => { alive = false; };
  }, [demoParam]);

  const referralUrl = `https://lironfit.lk/?ref=${profile.promoCode}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Train with me! Use my official LironFit.lk code ${profile.promoCode} for ${profile.discountLabel} on 100% authentic USA/UK supplements: ${referralUrl}`
  )}`;

  const formatRate = useCallback(
    (val: number) =>
      profile.cashbackType === "percentage"
        ? `${val}%`
        : `${formatLKR(val, false)} / order`,
    [profile.cashbackType]
  );

  // Usage & Conversion KPI calculations
  const totalCodeUses = orders.length;
  const uniqueClientsCount = useMemo(
    () => new Set(orders.map((o) => o.clientName.trim().toLowerCase())).size,
    [orders]
  );
  const avgOrderValueLkr = useMemo(
    () =>
      orders.length > 0
        ? Math.round(
            orders.reduce((sum, o) => sum + o.orderTotalLkr, 0) / orders.length
          )
        : 0,
    [orders]
  );

  // VIP Milestone calculations
  const sortedTiers = [...profile.commissionTiers].sort(
    (a, b) => a.salesTargetLkr - b.salesTargetLkr
  );
  const nextTier = sortedTiers.find(
    (t) =>
      t.salesTargetLkr > profile.totalReferralSalesLkr &&
      t.level > profile.currentLevel
  );
  const progressPct = nextTier
    ? Math.min(
        100,
        Math.round(
          (profile.totalReferralSalesLkr / nextTier.salesTargetLkr) * 100
        )
      )
    : 100;
  const remainingLkr = nextTier
    ? Math.max(0, nextTier.salesTargetLkr - profile.totalReferralSalesLkr)
    : 0;

  // Unified Passbook Ledger Rows
  const ledgerRows = useMemo<LedgerRow[]>(() => {
    const earningRows: LedgerRow[] = orders.map((o) => ({
      id: `earn_${o.orderId}`,
      date: o.date,
      ref: o.orderId,
      type: "ORDER COMMISSION",
      description: `Order #${o.orderId} â€¢ ${o.clientName} (${
        profile.isLevelSystemEnabled
          ? `LV ${profile.currentLevel} â€¢ ${profile.activeCashbackRate}%`
          : formatRate(profile.activeCashbackRate)
      })`,
      status: o.cashbackStatus,
      amountSigned: o.cashbackLkr,
    }));

    const last4 = profile.bankDetails.accountNumber.slice(-4);
    const withdrawalRows: LedgerRow[] = payouts.map((p) => ({
      id: `pay_${p.id}`,
      date: p.date,
      ref: p.payoutRef,
      type: "BANK PAYOUT",
      description: `Bank Transfer to ${profile.bankDetails.bankName} â€¢â€¢â€¢â€¢ ${last4}`,
      status: p.status === "PAID" ? "Paid Out" : "Requested",
      amountSigned: -p.amountLkr,
    }));

    return [...withdrawalRows, ...earningRows].filter((row) => {
      if (
        ledgerFilter === "EARNINGS (+ CREDITS)" &&
        row.type !== "ORDER COMMISSION"
      )
        return false;
      if (
        ledgerFilter === "WITHDRAWALS (- PAYOUTS)" &&
        row.type !== "BANK PAYOUT"
      )
        return false;
      return true;
    });
  }, [orders, payouts, profile, ledgerFilter, formatRate]);

  const totalEarnedLkr = orders.reduce((s, o) => s + o.cashbackLkr, 0);
  const totalWithdrawnLkr = payouts
    .filter((p) => p.status === "PAID")
    .reduce((s, p) => s + p.amountLkr, 0);

  // Partner Support Tickets synced from AdminContext
  const partnerTickets = useMemo(() => {
    return messages.filter(
      (m) =>
        m.isPartnerTicket &&
        (m.promoCode === profile.promoCode || m.email === profile.email)
    );
  }, [messages, profile.promoCode, profile.email]);

  const openTicketCount = useMemo(
    () => partnerTickets.filter((t) => !t.resolved).length,
    [partnerTickets]
  );

  const handleCopyCode = () => {
    navigator.clipboard.writeText(profile.promoCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
    showToast({
      type: "gold",
      title: `Code ${profile.promoCode} Copied`,
      subtitle: "Share this code with your gym clients.",
    });
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
    showToast({
      type: "gold",
      title: "Referral Link Copied",
      subtitle: referralUrl,
    });
  };

  const handleRequestCodeChange = () => {
    setTicketTopic("Promo Code Change Request");
    setTicketSubject("Promo Code Customization Request");
    setTicketMessage(
      `Hi LironFit Admin, I would like to request a promo code customization for my current code (${profile.promoCode}). Desired code: `
    );
    setActiveTab("PARTNER SUPPORT");
  };

  const handleExportStatementCsv = () => {
    const headers = [
      "Date",
      "Reference",
      "Type",
      "Description",
      "Status",
      "Amount (LKR)",
    ];
    const rows = ledgerRows.map((r) => [
      r.date,
      r.ref,
      r.type,
      r.description,
      r.status,
      r.amountSigned,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lironfit-statement-${profile.promoCode.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({
      type: "gold",
      title: "Statement CSV Exported",
      subtitle: `${ledgerRows.length} transactions downloaded.`,
    });
  };

  const handleSubmitPayoutRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.min(
      profile.pendingPayableLkr,
      Math.max(1, Math.round(Number(payoutAmount) || 0))
    );
    if (amt <= 0) return;

    let payoutRef = `REQ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    try {
      const res = await fetch("/api/partner/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partnerId: profile.id,
          amount: amt,
          referenceNo: `${profile.bankDetails.bankName} Â· ${profile.bankDetails.accountNumber}`,
          statusCode: "PENDING",
          note: "Partner portal withdrawal request",
        }),
      });
      if (res.ok) {
        const created = await res.json();
        if (created.payoutRef) payoutRef = created.payoutRef;
      }
    } catch {
      // fallback
    }

    const newReq: PartnerPayoutRecord = {
      id: `pp_${Date.now()}`,
      payoutRef,
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      amountLkr: amt,
      bankTransferRef: `${profile.bankDetails.bankName} Â· ${profile.bankDetails.accountNumber}`,
      status: "PENDING APPROVAL",
    };

    setPayouts((prev) => [newReq, ...prev]);
    setProfile((prev) => ({
      ...prev,
      pendingPayableLkr: Math.max(0, prev.pendingPayableLkr - amt),
    }));
    setShowPayoutModal(false);
    setActiveTab("CASHBACK LEDGER");
    showToast({
      type: "gold",
      title: "Payout Request Submitted",
      subtitle: `${formatLKR(amt, false)} saved to MySQL for LironFit Admin approval.`,
    });
  };

  const handleSendSupportTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) {
      showToast({
        type: "error",
        title: "Subject & Message Required",
        subtitle: "Complete your support ticket before sending.",
      });
      return;
    }

    const created = submitPartnerTicket({
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      promoCode: profile.promoCode,
      category: ticketTopic,
      subject: ticketSubject.trim(),
      message: ticketMessage.trim(),
    });
    setExpandedTicketId(created.id);
    setTicketSubject("");
    setTicketMessage("");
    showToast({
      type: "gold",
      title: "Ticket Sent to LironFit Admin",
      subtitle: `Reference ${created.ticketId} synced with Admin Inquiries.`,
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfile((prev) => ({
      ...prev,
      phone: phone.trim(),
      gymName: gymName.trim(),
      bankDetails: {
        bankName: bankName.trim(),
        accountHolder: accountHolder.trim(),
        accountNumber: accountNumber.trim(),
        branch: branch.trim(),
      },
    }));
    await fetch("/api/partner/dashboard", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerId: profile.id,
        phone: phone.trim(),
        gymOrBusiness: gymName.trim(),
        bankName: bankName.trim(),
        accountName: accountHolder.trim(),
        accountNumber: accountNumber.trim(),
        branch: branch.trim(),
      }),
    }).catch(() => {});
    showToast({
      type: "gold",
      title: "Partner Profile Updated",
      subtitle: "Bank & contact details saved to MySQL.",
    });
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw || newPw.length < 6) {
      showToast({
        type: "error",
        title: "Invalid Password",
        subtitle: "New password must be at least 6 characters.",
      });
      return;
    }
    if (newPw !== confirmPw) {
      showToast({
        type: "error",
        title: "Passwords Do Not Match",
        subtitle: "Ensure New Password and Confirm Password match.",
      });
      return;
    }
    const res = await fetch("/api/partner/dashboard", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerId: profile.id,
        currentPassword: currentPw,
        newPassword: newPw,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast({
        type: "error",
        title: "Password Update Failed",
        subtitle: err.error || "Check your current password.",
      });
      return;
    }
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    showToast({
      type: "gold",
      title: "Portal Password Updated",
      subtitle: "Your partner login credentials have been updated in MySQL.",
    });
  };

  const sidebarContent = (
    <>
      {/* Pinned Top Brand & Coach Identity */}
      <div className="shrink-0 p-5 border-b border-white/[0.08] space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline font-heading tracking-wider">
            <span className="text-lg font-black text-white">LIRONFIT</span>
            <span className="text-lg font-black text-[#d4af37] ml-0.5">.LK</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-[#d4af37]/15 border border-[#d4af37]/40 text-[9px] font-bold uppercase tracking-widest text-[#d4af37] shrink-0">
              PARTNER VAULT
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 rounded-lg bg-[#16161C] text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compact Coach Summary Pill */}
        <div className="p-3 rounded-xl bg-[#14141A] border border-white/[0.07] space-y-1.5">
          <div className="text-xs font-bold text-white truncate">
            {profile.name}
          </div>
          <div className="text-[11px] text-zinc-400 truncate">
            {profile.gymName}
          </div>
          <div className="flex items-center gap-1.5 pt-0.5">
            <span className="px-2 py-0.5 rounded bg-[#1C1911] border border-[#d4af37]/35 font-mono text-[10px] font-bold text-[#d4af37]">
              {formatRate(profile.activeCashbackRate)}
            </span>
            {profile.isLevelSystemEnabled && (
              <span className="px-2 py-0.5 rounded bg-[#d4af37] text-[#09090B] font-mono text-[10px] font-black">
                LV {profile.currentLevel}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Middle Vertical Navigation */}
      <nav
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1 scrollbar-thin"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                isActive
                  ? "bg-gradient-to-r from-[#d4af37] to-[#C5A059] text-[#09090B] shadow-md shadow-[#d4af37]/15"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-[#09090B]" : "text-zinc-400"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === "PARTNER SUPPORT" && openTicketCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-black leading-none shrink-0 ${
                    isActive
                      ? "bg-[#09090B]/20 text-[#09090B]"
                      : "bg-[#d4af37]/20 text-[#d4af37]"
                  }`}
                >
                  {openTicketCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Pinned Bottom Actions */}
      <div className="shrink-0 p-4 border-t border-white/[0.08] space-y-2">
        <Link
          href="/"
          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white hover:border-[#d4af37]/40 flex items-center justify-center gap-2 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#d4af37]" />
          <span>View Storefront</span>
        </Link>
        <button
          type="button"
          onClick={() => router.push("/partner/login")}
          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-red-950/25 border border-red-500/25 text-xs font-bold uppercase tracking-wider text-red-300 hover:bg-red-950/45 flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>SIGN OUT</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh pb-24 lg:pb-0 lg:h-dvh flex overflow-x-hidden lg:overflow-hidden bg-[#09090b] text-white">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 h-full flex-col bg-[#0e0e12] border-r border-white/[0.08]">
        {sidebarContent}
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/80"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full flex flex-col bg-[#0e0e12] border-r border-white/[0.08]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-full lg:overflow-hidden">
        {/* Responsive Top Header */}
        <header className="sticky top-0 z-30 h-14 shrink-0 px-3 sm:px-6 bg-[#09090b]/95 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[#16161C] border border-white/10 text-zinc-300 hover:text-white cursor-pointer shrink-0"
              aria-label="Open coach menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex lg:hidden items-baseline font-heading tracking-wider shrink-0">
              <span className="text-base font-black text-white">LIRONFIT</span>
              <span className="text-base font-black text-[#d4af37] ml-0.5">
                .LK
              </span>
            </div>

            <h1 className="hidden lg:block text-base font-black uppercase tracking-wider text-white font-heading truncate">
              {activeTab}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#16161C] border border-[#d4af37]/40 text-[11px] sm:text-xs font-mono font-bold text-[#d4af37] hover:bg-[#d4af37]/10 cursor-pointer"
            >
              <span className="hidden sm:inline">CODE:</span>
              <span>{profile.promoCode}</span>
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              disabled={profile.pendingPayableLkr <= 0}
              onClick={() => {
                setPayoutAmount(String(profile.pendingPayableLkr));
                setShowPayoutModal(true);
              }}
              className="px-3 sm:px-3.5 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider btn-lironfit-gold disabled:opacity-35 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Banknote className="w-3.5 h-3.5" />
              <span className="sm:hidden">Payout</span>
              <span className="hidden sm:inline">REQUEST PAYOUT</span>
            </button>
          </div>
        </header>

        {/* Scrollable Tab Content */}
        <main
          data-lenis-prevent
          className="flex-1 min-w-0 lg:min-h-0 lg:overflow-y-auto p-4 sm:p-6 scrollbar-thin"
        >
          {/* TAB 1: OVERVIEW & PROMO KIT */}
          {activeTab === "OVERVIEW & PROMO KIT" && (
            <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
              {/* Hero VIP Promo Code & Share Card */}
              <section className="rounded-2xl border border-[#d4af37]/40 bg-gradient-to-r from-[#14120d] via-[#111116] to-[#0e0e12] p-4 sm:p-6 shadow-xl">
                <div className="flex flex-col lg:flex-row lg:items-center gap-5 sm:gap-6">
                  {/* Left Side â€” Oversized Promo Code Display */}
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#d4af37]">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>YOUR EXCLUSIVE PARTNER PROMO CODE</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                      <div className="text-3xl sm:text-4xl font-black tracking-[0.18em] sm:tracking-[0.2em] text-[#d4af37] font-mono select-all break-all">
                        {profile.promoCode}
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/35 text-[11px] font-bold text-white">
                        Gives gym clients {profile.discountLabel}
                      </span>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={handleRequestCodeChange}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-[#d4af37] underline underline-offset-4 cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Request Code Change</span>
                      </button>
                    </div>
                  </div>

                  {/* Right Side â€” Share Kit & Quick Tools */}
                  <div className="flex-1 min-w-0 space-y-3 lg:border-l lg:border-white/[0.08] lg:pl-6">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                      Direct Referral Link &amp; Gym Share Kit
                    </div>

                    <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#09090B]/90 border border-white/10 min-w-0">
                      <span className="text-xs font-mono text-zinc-200 truncate flex-1 min-w-0">
                        {referralUrl.replace("https://", "")}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="text-[11px] font-bold text-[#d4af37] hover:underline shrink-0 cursor-pointer"
                      >
                        {copiedLink ? "Copied!" : "Copy"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="w-full min-h-[44px] px-3 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedCode ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>COPY CODE</span>
                      </button>

                      <a
                        href={whatsappShareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold uppercase tracking-wider text-emerald-300 hover:bg-emerald-500/25 inline-flex items-center justify-center gap-1.5 text-center"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>SHARE ON WHATSAPP</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="w-full min-h-[44px] px-3 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider btn-lironfit-dark inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedLink ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#d4af37]" />
                        )}
                        <span>COPY LINK</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowQrModal(true)}
                        className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[#16161C] border border-[#d4af37]/35 text-[11px] font-bold uppercase tracking-wider text-[#d4af37] hover:bg-[#d4af37]/10 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5 shrink-0" />
                        <span>GYM QR</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Row 1 â€” Code Usage & Conversion Metrics */}
              <section className="space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                  Code Usage &amp; Client Conversion Analytics
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                  <div className="min-w-0 p-3.5 sm:p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                        TOTAL CODE USES
                      </span>
                      <Hash className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                    </div>
                    <div className="text-lg sm:text-2xl font-black font-mono text-white">
                      {totalCodeUses}{" "}
                      <span className="text-[11px] sm:text-xs font-semibold text-zinc-400 font-sans">
                        Times
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 p-3.5 sm:p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                        UNIQUE CLIENTS
                      </span>
                      <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#38BDF8] shrink-0" />
                    </div>
                    <div className="text-lg sm:text-2xl font-black font-mono text-white">
                      {uniqueClientsCount}{" "}
                      <span className="text-[11px] sm:text-xs font-semibold text-zinc-400 font-sans">
                        People
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 p-3.5 sm:p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                        AVG. ORDER VALUE
                      </span>
                      <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                    </div>
                    <div className="text-lg sm:text-2xl font-black font-mono text-white truncate">
                      {formatLKR(avgOrderValueLkr, false)}
                    </div>
                  </div>

                  <div className="min-w-0 p-3.5 sm:p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                        CASHBACK RATE
                      </span>
                      <Percent className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-lg sm:text-2xl font-black font-mono text-[#d4af37]">
                        {formatRate(profile.activeCashbackRate)}
                      </span>
                      {profile.isLevelSystemEnabled && (
                        <span className="px-1.5 py-0.5 rounded bg-[#d4af37]/15 border border-[#d4af37]/40 text-[9px] sm:text-[10px] font-mono font-black text-[#d4af37]">
                          LV {profile.currentLevel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Row 2 â€” Financial Balances */}
              <section className="space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                  Financial Balances &amp; Payouts
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                  <div className="min-w-0 p-3.5 sm:p-4 rounded-xl bg-gradient-to-br from-[#1B1710] via-[#131318] to-[#0e0e12] border border-[#d4af37]/45 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#d4af37] truncate">
                        PENDING PAYABLE
                      </span>
                      <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                    </div>
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <span className="text-lg sm:text-2xl font-black font-mono text-white">
                        {formatLKR(profile.pendingPayableLkr, false)}
                      </span>
                      <button
                        type="button"
                        disabled={profile.pendingPayableLkr <= 0}
                        onClick={() => {
                          setPayoutAmount(String(profile.pendingPayableLkr));
                          setShowPayoutModal(true);
                        }}
                        className="px-2 py-1 rounded-lg text-[9px] sm:text-[10px] font-bold uppercase tracking-wider btn-lironfit-gold disabled:opacity-35 cursor-pointer shrink-0"
                      >
                        PAYOUT
                      </button>
                    </div>
                  </div>

                  <div className="min-w-0 p-3.5 sm:p-4 rounded-xl bg-[#0e0e12] border border-emerald-500/30 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-300 truncate">
                        TOTAL PAID OUT
                      </span>
                      <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                    </div>
                    <div className="text-lg sm:text-2xl font-black font-mono text-emerald-400 truncate">
                      {formatLKR(profile.totalPaidOutLkr, false)}
                    </div>
                  </div>

                  <div className="min-w-0 p-3.5 sm:p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                        LIFETIME EARNED
                      </span>
                      <Banknote className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#d4af37] shrink-0" />
                    </div>
                    <div className="text-lg sm:text-2xl font-black font-mono text-white truncate">
                      {formatLKR(totalEarnedLkr, false)}
                    </div>
                  </div>

                  <div className="min-w-0 p-3.5 sm:p-4 rounded-xl bg-[#0e0e12] border border-white/[0.08] space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                        REFERRAL SALES
                      </span>
                      <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#38BDF8] shrink-0" />
                    </div>
                    <div className="text-lg sm:text-2xl font-black font-mono text-white truncate">
                      {formatLKR(profile.totalReferralSalesLkr, false)}
                    </div>
                  </div>
                </div>
              </section>

              {/* Conditional VIP Level ("LV") Sales Milestone Tracker */}
              {profile.isLevelSystemEnabled && (
                <section className="p-4 sm:p-5 rounded-2xl bg-[#0e0e12] border border-[#d4af37]/30 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Trophy className="w-4 h-4 text-[#d4af37] shrink-0" />
                      <span className="font-bold uppercase tracking-wider text-white font-heading">
                        VIP SALES MILESTONE TRACKER
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#d4af37]/15 text-[#d4af37] font-mono text-[10px] font-bold">
                        LV {profile.currentLevel} â€¢{" "}
                        {formatRate(profile.activeCashbackRate)}
                      </span>
                    </div>

                    {nextTier && (
                      <span className="font-mono text-[11px] sm:text-xs text-zinc-300">
                        <strong className="text-[#d4af37]">
                          {formatLKR(remainingLkr, false)}
                        </strong>{" "}
                        more to unlock LV {nextTier.level} â€¢{" "}
                        {formatRate(nextTier.cashbackValue)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2.5 rounded-full bg-[#16161C] overflow-hidden border border-white/5">
                      <div
                        style={{ width: `${progressPct}%` }}
                        className="h-full bg-gradient-to-r from-[#d4af37] via-[#E2C275] to-[#38BDF8] rounded-full transition-all duration-500"
                      />
                    </div>
                    <span className="font-mono text-[11px] sm:text-xs font-bold text-[#d4af37] shrink-0">
                      {formatLKR(profile.totalReferralSalesLkr, false)} /{" "}
                      {nextTier ? formatLKR(nextTier.salesTargetLkr, false) : "MAX"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {sortedTiers.map((tier) => {
                      const unlocked = profile.currentLevel >= tier.level;
                      return (
                        <div
                          key={tier.level}
                          className={`px-2.5 sm:px-3 py-1.5 rounded-lg border text-[10px] sm:text-[11px] font-mono flex items-center gap-1.5 ${
                            unlocked
                              ? "bg-[#d4af37]/15 border-[#d4af37]/45 text-[#d4af37]"
                              : "bg-[#16161C] border-white/10 text-zinc-400"
                          }`}
                        >
                          <span className="font-black">LV {tier.level}</span>
                          <span>â€¢</span>
                          <span>{formatRate(tier.cashbackValue)}</span>
                          <span className="opacity-75">
                            ({formatLKR(tier.salesTargetLkr, false)}+)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Recent Code Redemptions Preview */}
              <section className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 bg-[#131318] border-b border-white/[0.08] flex items-center justify-between gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-white font-heading">
                    Recent Code Redemptions ({orders.slice(0, 5).length})
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("REFERRAL ORDERS")}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#d4af37] hover:underline cursor-pointer shrink-0"
                  >
                    <span>View All Orders</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {orders.slice(0, 5).map((ord) => (
                    <div
                      key={ord.orderId}
                      className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-xs hover:bg-white/[0.02]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-white">
                            {ord.orderId}
                          </span>
                          <span className="text-zinc-500">â€¢</span>
                          <span className="font-semibold text-zinc-200 truncate">
                            {ord.clientName}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            ({ord.date})
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {ord.supplementsOrdered}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                        <div className="hidden sm:block text-right">
                          <div className="font-mono font-bold text-white">
                            {formatLKR(ord.orderTotalLkr, false)}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            {ord.orderStatus}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-black text-[#d4af37]">
                            +{formatLKR(ord.cashbackLkr, false)}
                          </div>
                          <div
                            className={`text-[10px] ${
                              ord.cashbackStatus === "Credited"
                                ? "text-emerald-400"
                                : "text-amber-300"
                            }`}
                          >
                            {ord.cashbackStatus}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: CASHBACK LEDGER & STATEMENT */}
          {activeTab === "CASHBACK LEDGER" && (
            <div className="max-w-6xl mx-auto rounded-2xl border border-white/[0.08] bg-[#0e0e12] overflow-hidden flex flex-col">
              {/* Filter & Statement Export Bar */}
              <div className="px-4 py-3 bg-[#131318] border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden gap-2 pb-1 md:pb-0">
                  {(
                    [
                      "ALL TRANSACTIONS",
                      "EARNINGS (+ CREDITS)",
                      "WITHDRAWALS (- PAYOUTS)",
                    ] as LedgerFilter[]
                  ).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLedgerFilter(f)}
                      className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase shrink-0 cursor-pointer ${
                        ledgerFilter === f
                          ? "bg-[#d4af37] text-[#09090B]"
                          : "bg-[#16161C] border border-white/10 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {f}
                    </button>
                  ))}

                  <select
                    value={datePreset}
                    onChange={(e) =>
                      setDatePreset(e.target.value as LedgerDatePreset)
                    }
                    className="px-2.5 py-1.5 rounded-md bg-[#16161C] border border-white/10 text-[10px] font-bold uppercase text-zinc-200 focus:outline-none focus:border-[#d4af37] shrink-0"
                  >
                    <option value="ALL TIME">ALL TIME</option>
                    <option value="THIS MONTH">THIS MONTH</option>
                    <option value="LAST 30 DAYS">LAST 30 DAYS</option>
                    <option value="CUSTOM RANGE">CUSTOM RANGE</option>
                  </select>

                  {datePreset === "CUSTOM RANGE" && (
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="date"
                        value={customFrom}
                        onChange={(e) => setCustomFrom(e.target.value)}
                        className="px-2 py-1 rounded bg-[#16161C] border border-white/10 text-[10px] font-mono text-white [color-scheme:dark]"
                      />
                      <span className="text-zinc-500 text-[10px]">â†’</span>
                      <input
                        type="date"
                        value={customTo}
                        onChange={(e) => setCustomTo(e.target.value)}
                        className="px-2 py-1 rounded bg-[#16161C] border border-white/10 text-[10px] font-mono text-white [color-scheme:dark]"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportStatementCsv}
                    className="flex-1 sm:flex-none min-h-[38px] px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase btn-lironfit-dark inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>EXPORT CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 sm:flex-none min-h-[38px] px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase btn-lironfit-gold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>PRINT STATEMENT</span>
                  </button>
                </div>
              </div>

              {/* Mobile Stacked Ledger Cards (< md) */}
              <div className="md:hidden divide-y divide-white/[0.06]">
                {ledgerRows.map((row) => {
                  const isCredit = row.amountSigned >= 0;
                  return (
                    <div key={row.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-white">
                            {row.ref}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            {row.date}
                          </div>
                        </div>
                        <div
                          className={`font-mono font-black text-sm shrink-0 ${
                            isCredit ? "text-emerald-400" : "text-[#d4af37]"
                          }`}
                        >
                          {isCredit ? "+" : "-"}
                          {formatLKR(Math.abs(row.amountSigned), false)}
                        </div>
                      </div>

                      <p className="text-zinc-300 text-[11px] leading-snug">
                        {row.description}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            row.type === "ORDER COMMISSION"
                              ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                              : "bg-[#d4af37]/15 border-[#d4af37]/35 text-[#d4af37]"
                          }`}
                        >
                          {row.type}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            row.status === "Credited" ||
                            row.status === "Paid Out"
                              ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                              : "bg-amber-500/15 border-amber-500/35 text-amber-300"
                          }`}
                        >
                          {row.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tablet & Desktop Passbook Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <div id="printable-statement" className="min-w-[820px]">
                  <div className="hidden print:block pb-4 mb-4 border-b-2 border-black">
                    <h2 className="text-xl font-black">
                      LIRONFIT.LK â€” COACH EARNINGS &amp; PAYOUT STATEMENT
                    </h2>
                    <p className="text-xs">
                      Coach: {profile.name} ({profile.promoCode}) Â· Period:{" "}
                      {datePreset}
                    </p>
                    <p className="text-xs font-bold mt-1">
                      Total Earned: {formatLKR(totalEarnedLkr, false)} | Total
                      Withdrawn: {formatLKR(totalWithdrawnLkr, false)} | Pending
                      Balance: {formatLKR(profile.pendingPayableLkr, false)}
                    </p>
                  </div>

                  <div className="bg-[#0B0B0F] border-b border-white/[0.08] grid grid-cols-[minmax(145px,1.1fr)_minmax(145px,1fr)_minmax(260px,2fr)_minmax(120px,0.9fr)_minmax(130px,1fr)] items-center px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    <div>Date &amp; Ref</div>
                    <div>Type</div>
                    <div>Description</div>
                    <div>Status</div>
                    <div className="text-right">Amount (LKR)</div>
                  </div>

                  <div className="divide-y divide-white/[0.06]">
                    {ledgerRows.map((row) => {
                      const isCredit = row.amountSigned >= 0;
                      return (
                        <div
                          key={row.id}
                          className="grid grid-cols-[minmax(145px,1.1fr)_minmax(145px,1fr)_minmax(260px,2fr)_minmax(120px,0.9fr)_minmax(130px,1fr)] items-center px-5 py-3 text-xs hover:bg-white/[0.02]"
                        >
                          <div className="pr-3">
                            <div className="font-mono font-bold text-white">
                              {row.ref}
                            </div>
                            <div className="text-[10px] text-zinc-500">
                              {row.date}
                            </div>
                          </div>

                          <div className="pr-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                                row.type === "ORDER COMMISSION"
                                  ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                                  : "bg-[#d4af37]/15 border-[#d4af37]/35 text-[#d4af37]"
                              }`}
                            >
                              {row.type}
                            </span>
                          </div>

                          <div className="text-zinc-300 pr-3 truncate">
                            {row.description}
                          </div>

                          <div className="pr-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                row.status === "Credited" ||
                                row.status === "Paid Out"
                                  ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                                  : "bg-amber-500/15 border-amber-500/35 text-amber-300"
                              }`}
                            >
                              {row.status}
                            </span>
                          </div>

                          <div
                            className={`text-right font-mono font-black ${
                              isCredit ? "text-emerald-400" : "text-[#d4af37]"
                            }`}
                          >
                            {isCredit ? "+" : "-"}
                            {formatLKR(Math.abs(row.amountSigned), false)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: REFERRAL ORDERS */}
          {activeTab === "REFERRAL ORDERS" && (
            <div className="max-w-6xl mx-auto rounded-2xl border border-white/[0.08] bg-[#0e0e12] overflow-hidden">
              {/* Mobile Stacked Order Cards (< md) */}
              <div className="md:hidden divide-y divide-white/[0.06]">
                {orders.map((ord) => (
                  <div key={ord.orderId} className="p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-white">
                          {ord.orderId}
                        </div>
                        <div className="text-[11px] font-semibold text-zinc-200 mt-0.5">
                          {ord.clientName}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          {ord.date}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-black text-sm text-[#d4af37]">
                          +{formatLKR(ord.cashbackLkr, false)}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400">
                          Order: {formatLKR(ord.orderTotalLkr, false)}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-zinc-300 leading-snug">
                      {ord.supplementsOrdered}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          ord.orderStatus === "Delivered"
                            ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                            : "bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]"
                        }`}
                      >
                        {ord.orderStatus}
                      </span>
                      <span
                        className={`text-[10px] font-semibold ${
                          ord.cashbackStatus === "Credited"
                            ? "text-emerald-400"
                            : "text-amber-300"
                        }`}
                      >
                        Cashback: {ord.cashbackStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tablet & Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <div className="min-w-[820px]">
                  <div className="bg-[#131318] border-b border-white/[0.08] grid grid-cols-[minmax(130px,1fr)_minmax(140px,1.1fr)_minmax(220px,1.8fr)_minmax(120px,0.9fr)_minmax(115px,0.9fr)_minmax(145px,1.1fr)] items-center px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    <div>Order ID &amp; Date</div>
                    <div>Client Name</div>
                    <div>Supplements Ordered</div>
                    <div className="text-right">Order Total</div>
                    <div>Order Status</div>
                    <div className="text-right">Your Cashback</div>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {orders.map((ord) => (
                      <div
                        key={ord.orderId}
                        className="grid grid-cols-[minmax(130px,1fr)_minmax(140px,1.1fr)_minmax(220px,1.8fr)_minmax(120px,0.9fr)_minmax(115px,0.9fr)_minmax(145px,1.1fr)] items-center px-5 py-3.5 text-xs hover:bg-white/[0.02]"
                      >
                        <div>
                          <div className="font-mono font-bold text-white">
                            {ord.orderId}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            {ord.date}
                          </div>
                        </div>
                        <div className="font-semibold text-zinc-200 truncate pr-3">
                          {ord.clientName}
                        </div>
                        <div className="text-zinc-300 truncate pr-3">
                          {ord.supplementsOrdered}
                        </div>
                        <div className="text-right font-mono text-white">
                          {formatLKR(ord.orderTotalLkr, false)}
                        </div>
                        <div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              ord.orderStatus === "Delivered"
                                ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                                : "bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]"
                            }`}
                          >
                            {ord.orderStatus}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-black text-[#d4af37]">
                            +{formatLKR(ord.cashbackLkr, false)}
                          </div>
                          <div
                            className={`text-[10px] ${
                              ord.cashbackStatus === "Credited"
                                ? "text-emerald-400"
                                : "text-amber-300"
                            }`}
                          >
                            {ord.cashbackStatus}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PARTNER SUPPORT */}
          {activeTab === "PARTNER SUPPORT" && (
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Quick Ticket Composer */}
              <form
                onSubmit={handleSendSupportTicket}
                className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-[#0e0e12] border border-white/[0.08] space-y-4 min-w-0"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#d4af37]">
                  <LifeBuoy className="w-4 h-4" />
                  <span>Contact LironFit Admin</span>
                </div>

                <div className="flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap gap-2 pb-1 md:pb-0">
                  {SUPPORT_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setTicketTopic(topic)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border shrink-0 cursor-pointer ${
                        ticketTopic === topic
                          ? "bg-[#d4af37]/20 border-[#d4af37]/50 text-[#d4af37]"
                          : "bg-[#16161C] border-white/10 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="e.g. Payout / QR Standee Request"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37]"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Write your message to LironFit Admin..."
                    className="w-full px-3 py-2.5 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white focus:outline-none focus:border-[#d4af37] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>SEND TO ADMIN</span>
                </button>
              </form>

              {/* Right: Ticket Thread List */}
              <div className="lg:col-span-7 space-y-3 min-w-0">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Your Support Tickets ({partnerTickets.length})
                </h3>

                {partnerTickets.length === 0 ? (
                  <p className="text-xs text-zinc-500 p-5 rounded-2xl bg-[#0e0e12] border border-white/[0.08]">
                    No support tickets yet. Send a message on the left to reach
                    LironFit Admin.
                  </p>
                ) : (
                  partnerTickets.map((tkt) => {
                    const isExpanded =
                      expandedTicketId === tkt.id || Boolean(tkt.adminReply);
                    const statusLabel = tkt.resolved
                      ? "RESOLVED"
                      : tkt.adminReply
                      ? "REPLIED"
                      : "OPEN";
                    const followUps = localFollowUps[tkt.id] || [];

                    return (
                      <div
                        key={tkt.id}
                        className="p-4 rounded-2xl bg-[#0e0e12] border border-white/[0.08] space-y-2.5 text-xs"
                      >
                        <div
                          onClick={() =>
                            setExpandedTicketId(
                              expandedTicketId === tkt.id ? null : tkt.id
                            )
                          }
                          className="flex items-start justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-[#d4af37]">
                                {tkt.ticketId}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-[#16161C] text-zinc-400">
                                {tkt.category}
                              </span>
                            </div>
                            <p className="font-bold text-white mt-1 break-words">
                              {tkt.subject || tkt.category}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                              statusLabel === "RESOLVED"
                                ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                                : statusLabel === "REPLIED"
                                ? "bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]"
                                : "bg-amber-500/15 border-amber-500/35 text-amber-300"
                            }`}
                          >
                            {statusLabel}
                          </span>
                        </div>

                        <p className="text-zinc-300 break-words">{tkt.message}</p>

                        {isExpanded && (
                          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                            {tkt.adminReply && (
                              <div className="p-3 rounded-lg bg-[#d4af37]/10 border border-[#d4af37]/30">
                                <span className="text-[10px] font-bold uppercase text-[#d4af37] block">
                                  LironFit Admin Reply
                                </span>
                                <p className="text-zinc-200 mt-0.5">
                                  {tkt.adminReply}
                                </p>
                              </div>
                            )}

                            {followUps.map((msg, i) => (
                              <div
                                key={i}
                                className="p-2.5 rounded-lg bg-[#16161C] border border-white/10 text-zinc-300"
                              >
                                <span className="text-[10px] font-bold text-zinc-500 uppercase block">
                                  You
                                </span>
                                {msg}
                              </div>
                            ))}

                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={followUpDrafts[tkt.id] || ""}
                                onChange={(e) =>
                                  setFollowUpDrafts((prev) => ({
                                    ...prev,
                                    [tkt.id]: e.target.value,
                                  }))
                                }
                                placeholder="Write a follow-up reply..."
                                className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#16161C] border border-white/10 text-xs text-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const txt = (
                                    followUpDrafts[tkt.id] || ""
                                  ).trim();
                                  if (!txt) return;
                                  setLocalFollowUps((prev) => ({
                                    ...prev,
                                    [tkt.id]: [...(prev[tkt.id] || []), txt],
                                  }));
                                  setFollowUpDrafts((prev) => ({
                                    ...prev,
                                    [tkt.id]: "",
                                  }));
                                }}
                                className="px-3.5 min-h-[40px] rounded-lg btn-lironfit-dark text-[11px] font-bold uppercase cursor-pointer shrink-0"
                              >
                                Send
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PROFILE & SECURITY */}
          {activeTab === "PROFILE & SECURITY" && (
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              {/* Card 1: Coach Profile & Payout Bank Account */}
              <form
                onSubmit={handleSaveSettings}
                className="p-4 sm:p-5 rounded-2xl bg-[#0e0e12] border border-white/[0.08] space-y-4 min-w-0"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#d4af37]">
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Coach Profile &amp; Payout Bank Account</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Gym / Studio Name
                    </label>
                    <input
                      type="text"
                      value={gymName}
                      onChange={(e) => setGymName(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Branch
                    </label>
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={accountHolder}
                      onChange={(e) => setAccountHolder(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Account Number
                    </label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#16161C] border border-white/10 font-mono text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>SAVE BANK &amp; PROFILE</span>
                </button>
              </form>

              {/* Card 2: Change Portal Password */}
              <form
                onSubmit={handleUpdatePassword}
                className="p-4 sm:p-5 rounded-2xl bg-[#0e0e12] border border-white/[0.08] space-y-4 min-w-0"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Change Portal Password</span>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Current Password
                    </label>
                    <div className="relative w-full">
                      <input
                        type={showCurrentPw ? "text" : "password"}
                        value={currentPw}
                        onChange={(e) => setCurrentPw(e.target.value)}
                        placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                        className="w-full min-h-[44px] px-3.5 py-2.5 pr-11 rounded-lg bg-[#16161C] border border-white/10 text-white focus:outline-none focus:border-[#d4af37]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw((v) => !v)}
                        aria-label={
                          showCurrentPw ? "Hide current password" : "Show current password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white flex items-center justify-center w-8 h-8 cursor-pointer"
                      >
                        {showCurrentPw ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      New Password
                    </label>
                    <div className="relative w-full">
                      <input
                        type={showNewPw ? "text" : "password"}
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full min-h-[44px] px-3.5 py-2.5 pr-11 rounded-lg bg-[#16161C] border border-white/10 text-white focus:outline-none focus:border-[#d4af37]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw((v) => !v)}
                        aria-label={
                          showNewPw ? "Hide new password" : "Show new password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white flex items-center justify-center w-8 h-8 cursor-pointer"
                      >
                        {showNewPw ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {newPw.length > 0 && (
                      <span
                        className={`text-[10px] mt-1 block ${
                          newPw.length >= 8
                            ? "text-emerald-400"
                            : newPw.length >= 6
                            ? "text-[#d4af37]"
                            : "text-red-400"
                        }`}
                      >
                        Strength:{" "}
                        {newPw.length >= 8
                          ? "Strong"
                          : newPw.length >= 6
                          ? "Moderate"
                          : "Too short"}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase block mb-1">
                      Confirm New Password
                    </label>
                    <div className="relative w-full">
                      <input
                        type={showConfirmPw ? "text" : "password"}
                        value={confirmPw}
                        onChange={(e) => setConfirmPw(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full min-h-[44px] px-3.5 py-2.5 pr-11 rounded-lg bg-[#16161C] border border-white/10 text-white focus:outline-none focus:border-[#d4af37]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw((v) => !v)}
                        aria-label={
                          showConfirmPw
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white flex items-center justify-center w-8 h-8 cursor-pointer"
                      >
                        {showConfirmPw ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider btn-lironfit-gold cursor-pointer"
                >
                  UPDATE PASSWORD
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Mobile & Tablet Fixed Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0e0e12]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                isActive ? "text-[#d4af37]" : "text-zinc-400 hover:text-white"
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {item.id === "PARTNER SUPPORT" && openTicketCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[#d4af37]" />
                )}
              </div>
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Gym QR Standee Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div
            data-lenis-prevent
            className="w-[calc(100vw-2rem)] max-w-md max-h-[85dvh] overflow-y-auto bg-[#111115] border border-[#d4af37]/45 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl text-center"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#d4af37]" />
                <h3 className="text-sm font-black uppercase tracking-wider text-white font-heading">
                  Gym QR Standee Card
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-lg bg-[#16161C] text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-b from-[#17140D] to-[#09090B] border border-[#d4af37]/40 space-y-3">
              <div className="text-xs font-black tracking-widest uppercase text-white font-heading">
                LIRONFIT<span className="text-[#d4af37]">.LK</span>
              </div>
              <div className="text-[11px] text-zinc-300">
                Scan to Shop Official Supplements with{" "}
                <strong className="text-[#d4af37]">
                  {profile.discountLabel}
                </strong>
              </div>
              <div className="py-1">
                <PromoQrGraphic code={profile.promoCode} />
              </div>
              <div className="pt-1">
                <div className="text-[10px] uppercase tracking-widest text-zinc-400">
                  Use Partner Code at Checkout
                </div>
                <div className="text-2xl font-black font-mono tracking-[0.2em] text-[#d4af37] mt-0.5">
                  {profile.promoCode}
                </div>
                <div className="text-[10px] text-zinc-400 mt-1">
                  {profile.gymName} â€¢ {profile.name}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl text-xs font-bold uppercase btn-lironfit-gold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Standee</span>
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold uppercase btn-lironfit-dark cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Request Payout Modal */}
      {showPayoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={handleSubmitPayoutRequest}
            data-lenis-prevent
            className="w-[calc(100vw-2rem)] max-w-md max-h-[85dvh] overflow-y-auto bg-[#111115] border border-[#d4af37]/40 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Banknote className="w-4 h-4 text-[#d4af37]" />
                <h3 className="text-lg font-black uppercase text-white font-heading">
                  Request Cashback Payout
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPayoutModal(false)}
                className="p-1.5 rounded-lg bg-[#16161C] text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#16161C] border border-white/8 text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-400">Available Pending Balance:</span>
                <span className="font-mono font-bold text-[#d4af37]">
                  {formatLKR(profile.pendingPayableLkr, false)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-400 shrink-0">Destination Bank:</span>
                <span className="text-white font-semibold text-right break-words">
                  {profile.bankDetails.bankName} (
                  {profile.bankDetails.accountNumber})
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-zinc-300">
                Payout Amount (LKR) *
              </label>
              <input
                type="number"
                min={1}
                max={profile.pendingPayableLkr}
                required
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#16161C] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#d4af37]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowPayoutModal(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold uppercase btn-lironfit-dark cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-bold uppercase btn-lironfit-gold cursor-pointer"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function PartnerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] flex items-center justify-center text-xs font-mono uppercase tracking-widest text-zinc-500">
          Loading Partner Portal...
        </div>
      }
    >
      <PartnerDashboardInner />
    </Suspense>
  );
}
