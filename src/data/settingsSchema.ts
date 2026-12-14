export type FeeValueType = "fixed_lkr" | "percentage";
export type FeeAppliesTo = "All Orders" | "COD Only" | "Express Only";

export interface CustomFeeCharge {
  id: string;
  name: string;
  feeType: FeeValueType;
  value: number;
  appliesTo: FeeAppliesTo;
  isActive: boolean;
}

export interface CourierPartner {
  id: string;
  name: string;
  hotline: string;
  baseRateLkr: number;
  trackingUrlTemplate: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface AdminSettingsState {
  deliveryZones: {
    colomboCity: number;
    colomboSuburbsGampaha: number;
    islandwideOutstation: number;
  };
  freeDeliveryEnabled: boolean;
  freeDeliveryThresholdLkr: number;
  codSurchargeLkr: number;
  handlingFee: {
    enabled: boolean;
    feeType: FeeValueType;
    value: number;
  };
  customFees: CustomFeeCharge[];
  couriers: CourierPartner[];
  payments: {
    cardEnabled: boolean;
    cardMerchantId: string;
    kokoEnabled: boolean;
    kokoFeePercent: number;
    kokoMinLkr: number;
    kokoMaxLkr: number;
    bankEnabled: boolean;
    bankName: string;
    bankAccountHolder: string;
    bankAccountNumber: string;
    bankBranch: string;
    bankWhatsappSlipNumber: string;
    codEnabled: boolean;
    codMaxOrderLkr: number;
  };
  storeIdentity: {
    storeName: string;
    hotline: string;
    whatsapp: string;
    email: string;
    announcementText: string;
    warehouseAddress: string;
  };
  stockSystem: {
    lowStockThreshold: number;
    outOfStockVisibility: "show_badge" | "hide_storefront";
    qrVerificationEnabled: boolean;
  };
}

export const INITIAL_SETTINGS: AdminSettingsState = {
  deliveryZones: {
    colomboCity: 350,
    colomboSuburbsGampaha: 450,
    islandwideOutstation: 650,
  },
  freeDeliveryEnabled: true,
  freeDeliveryThresholdLkr: 25000,
  codSurchargeLkr: 150,
  handlingFee: {
    enabled: false,
    feeType: "fixed_lkr",
    value: 150,
  },
  customFees: [
    {
      id: "fee_express",
      name: "Express Same-Day Dispatch",
      feeType: "fixed_lkr",
      value: 750,
      appliesTo: "Express Only",
      isActive: true,
    },
    {
      id: "fee_thermal",
      name: "Insulated Thermal Wrap",
      feeType: "fixed_lkr",
      value: 250,
      appliesTo: "All Orders",
      isActive: false,
    },
  ],
  couriers: [
    {
      id: "cour_promptx",
      name: "PromptX Courier",
      hotline: "+94 11 744 8800",
      baseRateLkr: 450,
      trackingUrlTemplate: "https://track.promptx.lk/{waybill}",
      isDefault: true,
      isActive: true,
    },
    {
      id: "cour_domex",
      name: "Domex",
      hotline: "+94 11 775 9759",
      baseRateLkr: 500,
      trackingUrlTemplate: "https://domex.lk/track/{waybill}",
      isDefault: false,
      isActive: true,
    },
    {
      id: "cour_koombiyo",
      name: "Koombiyo Delivery",
      hotline: "+94 11 788 6786",
      baseRateLkr: 420,
      trackingUrlTemplate: "https://koombiyodelivery.lk/track/{waybill}",
      isDefault: false,
      isActive: true,
    },
    {
      id: "cour_pronto",
      name: "Pronto Lanka",
      hotline: "+94 11 230 0300",
      baseRateLkr: 550,
      trackingUrlTemplate: "https://prontolanka.lk/track/{waybill}",
      isDefault: false,
      isActive: false,
    },
  ],
  payments: {
    cardEnabled: true,
    cardMerchantId: "PH-LIRONFIT-LK-2026",
    kokoEnabled: true,
    kokoFeePercent: 9,
    kokoMinLkr: 5000,
    kokoMaxLkr: 150000,
    bankEnabled: true,
    bankName: "Hatton National Bank (HNB)",
    bankAccountHolder: "LironFit Nutrition (Pvt) Ltd",
    bankAccountNumber: "004010558291",
    bankBranch: "Colombo 03 â€” Kollupitiya",
    bankWhatsappSlipNumber: "+94 77 234 5678",
    codEnabled: true,
    codMaxOrderLkr: 55000,
  },
  storeIdentity: {
    storeName: "LironFit.lk",
    hotline: "+94 11 234 5678",
    whatsapp: "+94 77 234 5678",
    email: "concierge@lironfit.lk",
    announcementText:
      "FREE ISLANDWIDE DELIVERY OVER RS. 25,000 Â· 100% QR BATCH VERIFIED IMPORTS",
    warehouseAddress:
      "No. 42, Galle Road, Colombo 03, Western Province, Sri Lanka",
  },
  stockSystem: {
    lowStockThreshold: 5,
    outOfStockVisibility: "show_badge",
    qrVerificationEnabled: true,
  },
};
