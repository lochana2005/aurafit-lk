import { CommissionTier, DiscountValueType } from "@/data/affiliateSchema";

export interface PartnerProfile {
  id: string;
  name: string;
  gymName: string;
  email: string;
  phone: string;
  promoCode: string;
  discountLabel: string;
  isLevelSystemEnabled: boolean;
  cashbackType: DiscountValueType;
  baseRate: number;
  currentLevel: number;
  activeCashbackRate: number;
  commissionTiers: CommissionTier[];
  totalReferralSalesLkr: number;
  pendingPayableLkr: number;
  totalPaidOutLkr: number;
  bankDetails: {
    bankName: string;
    accountHolder: string;
    accountNumber: string;
    branch: string;
  };
}

export interface PartnerReferralOrder {
  orderId: string;
  date: string;
  clientName: string;
  supplementsOrdered: string;
  orderTotalLkr: number;
  orderStatus: "Delivered" | "In Transit" | "Packing";
  cashbackLkr: number;
  cashbackStatus: "Credited" | "Pending Delivery";
}

export interface PartnerPayoutRecord {
  id: string;
  payoutRef: string;
  date: string;
  amountLkr: number;
  bankTransferRef: string;
  status: "PAID" | "PENDING APPROVAL";
}

export interface PartnerDemoDataset {
  profile: PartnerProfile;
  orders: PartnerReferralOrder[];
  payouts: PartnerPayoutRecord[];
}

export const PARTNER_DEMOS: Record<"kasun" | "rohan", PartnerDemoDataset> = {
  kasun: {
    profile: {
      id: "coach_kasun_01",
      name: "Coach Kasun Wijesinghe",
      gymName: "IronWorks Colombo 03",
      email: "kasun.coach@gmail.com",
      phone: "+94 77 512 8840",
      promoCode: "COACH10",
      discountLabel: "10% OFF",
      isLevelSystemEnabled: true,
      cashbackType: "percentage",
      baseRate: 5,
      currentLevel: 1,
      activeCashbackRate: 5,
      commissionTiers: [
        { level: 1, salesTargetLkr: 0, cashbackValue: 5 },
        { level: 2, salesTargetLkr: 100000, cashbackValue: 8 },
        { level: 3, salesTargetLkr: 250000, cashbackValue: 10 },
      ],
      totalReferralSalesLkr: 72500,
      pendingPayableLkr: 3150,
      totalPaidOutLkr: 1500,
      bankDetails: {
        bankName: "Sampath Bank",
        accountHolder: "K. M. Kasun Wijesinghe",
        accountNumber: "100452889102",
        branch: "Colombo 03 — Kollupitiya",
      },
    },
    orders: [
      {
        orderId: "AF-2026-8492",
        date: "Nov 28, 2026",
        clientName: "Kasun Perera",
        supplementsOrdered: "Gold Standard 100% Isolate (5 lbs) × 1",
        orderTotalLkr: 35425,
        orderStatus: "Packing",
        cashbackLkr: 1463,
        cashbackStatus: "Pending Delivery",
      },
      {
        orderId: "AF-2026-7105",
        date: "Nov 27, 2026",
        clientName: "Dilshan Jayawardena",
        supplementsOrdered: "C4 Original Explosive Pre-Workout × 1",
        orderTotalLkr: 18900,
        orderStatus: "In Transit",
        cashbackLkr: 945,
        cashbackStatus: "Pending Delivery",
      },
      {
        orderId: "AF-2026-6410",
        date: "Nov 19, 2026",
        clientName: "Sahan Bandara",
        supplementsOrdered: "Micronized Creatine (400g) + BCAA × 1",
        orderTotalLkr: 18175,
        orderStatus: "Delivered",
        cashbackLkr: 742,
        cashbackStatus: "Credited",
      },
    ],
    payouts: [
      {
        id: "pp_1",
        payoutRef: "PAY-2026-441",
        date: "Nov 26, 2026",
        amountLkr: 1500,
        bankTransferRef: "Sampath Bank Transfer #SB-90214",
        status: "PAID",
      },
    ],
  },
  rohan: {
    profile: {
      id: "coach_rohan_02",
      name: "Rohan Fitness Studio",
      gymName: "Negombo Performance Hub",
      email: "rohan@fitstudio.lk",
      phone: "+94 71 904 3311",
      promoCode: "ROHAN1500",
      discountLabel: "Rs. 1,500 OFF",
      isLevelSystemEnabled: false,
      cashbackType: "fixed_lkr",
      baseRate: 1000,
      currentLevel: 1,
      activeCashbackRate: 1000,
      commissionTiers: [{ level: 1, salesTargetLkr: 0, cashbackValue: 1000 }],
      totalReferralSalesLkr: 82000,
      pendingPayableLkr: 2000,
      totalPaidOutLkr: 2000,
      bankDetails: {
        bankName: "Commercial Bank",
        accountHolder: "Rohan Fitness Studio (Pvt) Ltd",
        accountNumber: "8002914402",
        branch: "Negombo Main",
      },
    },
    orders: [
      {
        orderId: "AF-2026-7055",
        date: "Nov 27, 2026",
        clientName: "Nadeesha Fernando",
        supplementsOrdered: "Critical Mass Original (6 kg) + Creatine",
        orderTotalLkr: 41000,
        orderStatus: "Packing",
        cashbackLkr: 1000,
        cashbackStatus: "Pending Delivery",
      },
      {
        orderId: "AF-2026-6120",
        date: "Nov 14, 2026",
        clientName: "Kavinda De Silva",
        supplementsOrdered: "Critical Mass Original (6 kg) × 1",
        orderTotalLkr: 41000,
        orderStatus: "Delivered",
        cashbackLkr: 1000,
        cashbackStatus: "Credited",
      },
    ],
    payouts: [
      {
        id: "pp_2",
        payoutRef: "PAY-2026-390",
        date: "Nov 20, 2026",
        amountLkr: 2000,
        bankTransferRef: "Commercial Bank SLIPS #CB-7712",
        status: "PAID",
      },
    ],
  },
};
