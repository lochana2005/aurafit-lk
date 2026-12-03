import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import { generateNextId, ID_PREFIXES } from "../src/lib/idGenerator";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("🌱 Seeding AuraFit.lk relational MySQL vault with short sequential IDs...");

  // ── 1. LOOKUP TABLES (Short Readable IDs) ─────────────────────────────────
  const rolesData = [
    { id: "ROL-CUST", code: "CUSTOMER", label: "Customer", badgeColor: "#38BDF8", sortOrder: 1 },
    { id: "ROL-ADMIN", code: "ADMIN", label: "Administrator", badgeColor: "#E2C275", sortOrder: 2 },
    { id: "ROL-CASH", code: "CASHIER", label: "POS Cashier", badgeColor: "#A78BFA", sortOrder: 3 },
  ];
  const roleMap: Record<string, string> = {};
  for (const r of rolesData) {
    const rec = await prisma.role.upsert({
      where: { code: r.code },
      update: { label: r.label, badgeColor: r.badgeColor, sortOrder: r.sortOrder },
      create: r,
    });
    roleMap[r.code] = rec.id;
  }

  const generalStatusesData = [
    { id: "GS-ACTIVE", code: "ACTIVE", label: "Active", badgeColor: "#10B981", sortOrder: 1 },
    { id: "GS-INACT", code: "INACTIVE", label: "Inactive", badgeColor: "#71717A", sortOrder: 2 },
    { id: "GS-HIDDEN", code: "HIDDEN", label: "Hidden", badgeColor: "#52525B", sortOrder: 3 },
    { id: "GS-LOW", code: "LOW_STOCK", label: "Low Stock", badgeColor: "#F59E0B", sortOrder: 4 },
    { id: "GS-OUT", code: "OUT_OF_STOCK", label: "Out of Stock", badgeColor: "#EF4444", sortOrder: 5 },
    { id: "GS-DRAFT", code: "DRAFT", label: "Draft", badgeColor: "#38BDF8", sortOrder: 6 },
    { id: "GS-PEND", code: "PENDING_APPROVAL", label: "Pending Approval", badgeColor: "#EAB308", sortOrder: 7 },
    { id: "GS-SUSP", code: "SUSPENDED", label: "Suspended", badgeColor: "#F97316", sortOrder: 8 },
    { id: "GS-PAUSED", code: "PAUSED", label: "Paused", badgeColor: "#A855F7", sortOrder: 9 },
    { id: "GS-EXP", code: "EXPIRED", label: "Expired", badgeColor: "#9CA3AF", sortOrder: 10 },
    { id: "GS-REV", code: "REVOKED", label: "Revoked", badgeColor: "#DC2626", sortOrder: 11 },
    { id: "GS-ARCH", code: "ARCHIVED", label: "Archived", badgeColor: "#3F3F46", sortOrder: 12 },
  ];
  const gsMap: Record<string, string> = {};
  for (const s of generalStatusesData) {
    const rec = await prisma.generalStatus.upsert({
      where: { code: s.code },
      update: { label: s.label, badgeColor: s.badgeColor, sortOrder: s.sortOrder },
      create: s,
    });
    gsMap[s.code] = rec.id;
  }

  const orderStatusesData = [
    { id: "OS-PLACED", code: "ORDER_PLACED", label: "Order Placed", badgeColor: "#38BDF8", sortOrder: 1 },
    { id: "OS-PACKED", code: "PACKED_QR_SEALED", label: "Packed & QR Sealed", badgeColor: "#E2C275", sortOrder: 2 },
    { id: "OS-COURIER", code: "HANDED_TO_COURIER", label: "Handed to Courier", badgeColor: "#A78BFA", sortOrder: 3 },
    { id: "OS-TRANSIT", code: "IN_TRANSIT", label: "In Transit", badgeColor: "#F59E0B", sortOrder: 4 },
    { id: "OS-OUTDEL", code: "OUT_FOR_DELIVERY", label: "Out for Delivery", badgeColor: "#06B6D4", sortOrder: 5 },
    { id: "OS-DELIV", code: "DELIVERED", label: "Delivered", badgeColor: "#10B981", sortOrder: 6 },
    { id: "OS-CANCEL", code: "CANCELLED", label: "Cancelled", badgeColor: "#EF4444", sortOrder: 7 },
    { id: "OS-RETURN", code: "RETURNED", label: "Returned", badgeColor: "#F97316", sortOrder: 8 },
  ];
  const osMap: Record<string, string> = {};
  for (const s of orderStatusesData) {
    const rec = await prisma.orderStatus.upsert({
      where: { code: s.code },
      update: { label: s.label, badgeColor: s.badgeColor, sortOrder: s.sortOrder },
      create: s,
    });
    osMap[s.code] = rec.id;
  }

  const paymentStatusesData = [
    { id: "PS-PEND", code: "PENDING", label: "Pending", badgeColor: "#F59E0B", sortOrder: 1 },
    { id: "PS-PAID", code: "PAID", label: "Paid", badgeColor: "#10B981", sortOrder: 2 },
    { id: "PS-KOKO", code: "KOKO_INSTALLMENT_ACTIVE", label: "KOKO 3x Active", badgeColor: "#A78BFA", sortOrder: 3 },
    { id: "PS-FAIL", code: "FAILED", label: "Failed", badgeColor: "#EF4444", sortOrder: 4 },
    { id: "PS-REFUND", code: "REFUNDED", label: "Refunded", badgeColor: "#38BDF8", sortOrder: 5 },
    { id: "PS-VOID", code: "VOIDED", label: "Voided", badgeColor: "#71717A", sortOrder: 6 },
  ];
  const payMap: Record<string, string> = {};
  for (const s of paymentStatusesData) {
    const rec = await prisma.paymentStatus.upsert({
      where: { code: s.code },
      update: { label: s.label, badgeColor: s.badgeColor, sortOrder: s.sortOrder },
      create: s,
    });
    payMap[s.code] = rec.id;
  }

  const payoutStatusesData = [
    { id: "PO-PEND", code: "PENDING", label: "Pending Approval", badgeColor: "#F59E0B", sortOrder: 1 },
    { id: "PO-APPR", code: "APPROVED", label: "Approved", badgeColor: "#38BDF8", sortOrder: 2 },
    { id: "PO-PAID", code: "PAID", label: "Paid", badgeColor: "#10B981", sortOrder: 3 },
    { id: "PO-REJ", code: "REJECTED", label: "Rejected", badgeColor: "#EF4444", sortOrder: 4 },
  ];
  const payoutMap: Record<string, string> = {};
  for (const s of payoutStatusesData) {
    const rec = await prisma.payoutStatus.upsert({
      where: { code: s.code },
      update: { label: s.label, badgeColor: s.badgeColor, sortOrder: s.sortOrder },
      create: s,
    });
    payoutMap[s.code] = rec.id;
  }

  const ticketStatusesData = [
    { id: "TS-NEW", code: "NEW", label: "New", badgeColor: "#38BDF8", sortOrder: 1 },
    { id: "TS-PROG", code: "IN_PROGRESS", label: "In Progress", badgeColor: "#F59E0B", sortOrder: 2 },
    { id: "TS-RES", code: "RESOLVED", label: "Resolved", badgeColor: "#10B981", sortOrder: 3 },
    { id: "TS-CLOSED", code: "CLOSED", label: "Closed", badgeColor: "#71717A", sortOrder: 4 },
  ];
  const ticketMap: Record<string, string> = {};
  for (const s of ticketStatusesData) {
    const rec = await prisma.ticketStatus.upsert({
      where: { code: s.code },
      update: { label: s.label, badgeColor: s.badgeColor, sortOrder: s.sortOrder },
      create: s,
    });
    ticketMap[s.code] = rec.id;
  }
  console.log("  ✓ Seeded 6 Lookup Tables with short readable IDs");

  // ── 2. USERS & ADDRESSES ──────────────────────────────────────────────────
  const ensureUser = async (data: {
    name: string;
    email: string;
    phone: string;
    passwordPlain: string;
    fitnessGoal: string;
    roleId: string;
  }) => {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) return existing;
    const id = await generateNextId(prisma, ID_PREFIXES.USER);
    return prisma.user.create({
      data: {
        id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: hashPassword(data.passwordPlain),
        fitnessGoal: data.fitnessGoal,
        roleId: data.roleId,
        statusId: gsMap["ACTIVE"],
      },
    });
  };

  const adminUser = await ensureUser({
    name: "AuraFit Vault Admin",
    email: "admin@aurafit.lk",
    phone: "+94 11 234 5678",
    passwordPlain: "Admin@2026",
    fitnessGoal: "Strength & Power",
    roleId: roleMap["ADMIN"],
  });

  const customerUser = await ensureUser({
    name: "Kasun Perera",
    email: "athlete@aurafit.lk",
    phone: "77 123 4567",
    passwordPlain: "Athlete@2026",
    fitnessGoal: "Muscle Gain",
    roleId: roleMap["CUSTOMER"],
  });

  const cashierUser = await ensureUser({
    name: "Colombo 03 POS Cashier",
    email: "cashier@aurafit.lk",
    phone: "+94 11 234 5679",
    passwordPlain: "Cashier@2026",
    fitnessGoal: "General Wellness",
    roleId: roleMap["CASHIER"],
  });

  const existingAddresses = await prisma.address.count({ where: { userId: customerUser.id } });
  if (existingAddresses === 0) {
    await prisma.address.create({
      data: {
        id: await generateNextId(prisma, ID_PREFIXES.ADDRESS),
        userId: customerUser.id,
        label: "Home / Primary Residence",
        recipientName: "Kasun Perera",
        street: "No. 45/2, Galle Road, Apartment 4B",
        city: "Kollupitiya",
        district: "Colombo",
        postalCode: "00300",
        phone: "77 123 4567",
        isDefault: true,
      },
    });
    await prisma.address.create({
      data: {
        id: await generateNextId(prisma, ID_PREFIXES.ADDRESS),
        userId: customerUser.id,
        label: "Fitness Center Locker",
        recipientName: "Kasun Perera",
        street: "Level 2, Colombo City Centre",
        city: "Colombo 02",
        district: "Colombo",
        postalCode: "00200",
        phone: "77 123 4567",
        isDefault: false,
      },
    });
  }
  console.log(`  ✓ Users seeded: ${adminUser.id}, ${customerUser.id}, ${cashierUser.id}`);

  // ── 3. CATEGORIES & BRANDS ────────────────────────────────────────────────
  const categoryData = [
    { name: "Whey Protein", slug: "whey-protein", tagline: "Ultra-pure isolates & blends", imageUrl: "/images/categories/whey-protein.png", sortOrder: 1 },
    { name: "Mass Gainer", slug: "mass-gainer", tagline: "Clean caloric surplus formulas", imageUrl: "/images/categories/mass-gainer.png", sortOrder: 2 },
    { name: "Creatine", slug: "creatine", tagline: "Micronized ATP strength fuel", imageUrl: "/images/categories/creatine.png", sortOrder: 3 },
    { name: "Pre Workout", slug: "pre-workout", tagline: "Explosive focus & nitric pump", imageUrl: "/images/categories/pre-workout.png", sortOrder: 4 },
    { name: "BCAA", slug: "bcaa", tagline: "Intra-workout amino recovery", imageUrl: "/images/categories/bcaa.png", sortOrder: 5 },
    { name: "Amino", slug: "amino", tagline: "Essential EAA & hydration support", imageUrl: "/images/categories/amino.png", sortOrder: 6 },
    { name: "Fat Burner", slug: "fat-burner", tagline: "Thermogenic shred & metabolism", imageUrl: "/images/categories/fat-burner.png", sortOrder: 7 },
    { name: "Multivitamins", slug: "multivitamins", tagline: "Daily athlete micronutrient packs", imageUrl: "/images/categories/multivitamins.png", sortOrder: 8 },
  ];
  const catMap: Record<string, string> = {};
  for (const cat of categoryData) {
    const existing = await prisma.category.findUnique({ where: { slug: cat.slug } });
    if (existing) {
      catMap[cat.slug] = existing.id;
    } else {
      const rec = await prisma.category.create({
        data: {
          id: await generateNextId(prisma, ID_PREFIXES.CATEGORY),
          ...cat,
          statusId: gsMap["ACTIVE"],
        },
      });
      catMap[cat.slug] = rec.id;
    }
  }

  const brandData = [
    { name: "Optimum Nutrition", slug: "optimum-nutrition", originCountry: "USA Direct" },
    { name: "Dymatize", slug: "dymatize", originCountry: "USA Direct" },
    { name: "MuscleTech", slug: "muscletech", originCountry: "USA Direct" },
    { name: "Applied Nutrition", slug: "applied-nutrition", originCountry: "UK Direct" },
    { name: "Ronnie Coleman", slug: "ronnie-coleman", originCountry: "USA Direct" },
    { name: "Cellucor", slug: "cellucor", originCountry: "USA Direct" },
  ];
  const brandMap: Record<string, string> = {};
  for (const br of brandData) {
    const existing = await prisma.brand.findUnique({ where: { slug: br.slug } });
    if (existing) {
      brandMap[br.slug] = existing.id;
    } else {
      const rec = await prisma.brand.create({
        data: {
          id: await generateNextId(prisma, ID_PREFIXES.BRAND),
          ...br,
          statusId: gsMap["ACTIVE"],
        },
      });
      brandMap[br.slug] = rec.id;
    }
  }
  console.log("  ✓ 8 Categories (CAT-001..008) & 6 Brands (BRD-001..006) seeded");

  // ── 4. PRODUCTS + STOCK LOGS (LI-AF-001...) ───────────────────────────────
  const productsSeed = [
    {
      slug: "optimum-nutrition-gold-standard-isolate",
      name: "Gold Standard 100% Isolate (5 lbs)",
      sku: "AF-ON-ISO-5LB",
      barcode: "748927056013",
      categoryId: catMap["whey-protein"],
      brandId: brandMap["optimum-nutrition"],
      trainingGoal: "Muscle Gain",
      weight: "5.0 lbs",
      servings: 74,
      flavors: ["Double Rich Chocolate", "French Vanilla", "Strawberry Shake"],
      costPrice: 23400,
      cashPrice: 32500,
      originalPrice: 36000,
      discountType: "fixed_lkr",
      discountValue: 3500,
      stock: 24,
      lowStockLimit: 5,
      highlightTag: "BEST SELLER",
      coverImage: "/images/products/gold-standard-isolate.png",
      keyHighlights: ["25g Hydrolyzed & Ultra-Filtered Whey Isolate", "5.5g Naturally Occurring BCAAs", "Banned Substance Tested & QR Batch Verified"],
      description: "Laboratory-verified Optimum Nutrition Gold Standard 100% Isolate imported directly from Aurora, IL, USA.",
    },
    {
      slug: "dymatize-iso100-hydrolyzed-whey",
      name: "ISO100 Hydrolyzed 100% Whey Isolate (5 lbs)",
      sku: "AF-DYM-ISO100-5LB",
      barcode: "705016351205",
      categoryId: catMap["whey-protein"],
      brandId: brandMap["dymatize"],
      trainingGoal: "Lean Cutting",
      weight: "5.0 lbs",
      servings: 71,
      flavors: ["Gourmet Chocolate", "Fudge Brownie", "Birthday Cake"],
      costPrice: 25900,
      cashPrice: 34900,
      originalPrice: 38000,
      discountType: "fixed_lkr",
      discountValue: 3100,
      stock: 18,
      lowStockLimit: 5,
      highlightTag: "TOP RATED",
      coverImage: "/images/products/iso100-hydrolyzed.png",
      keyHighlights: ["25g Hydrolyzed Whey Isolate", "<1g Sugar & Fat per Serving", "Fastest Post-Workout Amino Uptake"],
      description: "Award-winning hydrolyzed whey protein isolate engineered for lean hypertrophy and lactose-sensitive athletes.",
    },
    {
      slug: "muscletech-nitro-tech-ripped",
      name: "Nitro-Tech Ripped Lean Protein (4 lbs)",
      sku: "AF-MT-NTRIP-4LB",
      barcode: "631656710915",
      categoryId: catMap["whey-protein"],
      brandId: brandMap["muscletech"],
      trainingGoal: "Lean Cutting",
      weight: "4.0 lbs",
      servings: 42,
      flavors: ["French Vanilla", "Chocolate Fudge"],
      costPrice: 20500,
      cashPrice: 28500,
      originalPrice: 31500,
      discountType: "fixed_lkr",
      discountValue: 3000,
      stock: 11,
      lowStockLimit: 5,
      highlightTag: null,
      coverImage: "/images/products/nitro-tech-ripped.png",
      keyHighlights: ["30g Ultra-Clean Protein Peptides", "500mg L-Carnitine L-Tartrate & CLA", "Weight Loss + Lean Muscle Formula"],
      description: "Ultimate protein + thermogenic cutting matrix combining pure whey peptides with C. canephora robusta.",
    },
    {
      slug: "ronnie-coleman-king-mass-xl",
      name: "King Mass XL Super Weight Gainer (15 lbs)",
      sku: "AF-RC-KMASS-15LB",
      barcode: "852820003812",
      categoryId: catMap["mass-gainer"],
      brandId: brandMap["ronnie-coleman"],
      trainingGoal: "Muscle Gain",
      weight: "15.0 lbs",
      servings: 108,
      flavors: ["Dark Chocolate", "Cookies & Cream", "Strawberry"],
      costPrice: 28200,
      cashPrice: 38900,
      originalPrice: 42500,
      discountType: "fixed_lkr",
      discountValue: 3600,
      stock: 4,
      lowStockLimit: 5,
      highlightTag: "VERIFIED ORIGINAL",
      coverImage: "/images/products/king-mass-xl.png",
      keyHighlights: ["60g Quality Protein per Full Serving", "1000+ Clean Surplus Calories", "Enriched with Creatine & Glutamine"],
      description: "Heavyweight caloric surplus mass gainer formulated for hardgainers seeking rapid size and strength.",
    },
    {
      slug: "applied-nutrition-critical-mass",
      name: "Critical Mass Professional Weight Gainer (13.2 lbs)",
      sku: "AF-AN-CMASS-6KG",
      barcode: "5060469984122",
      categoryId: catMap["mass-gainer"],
      brandId: brandMap["applied-nutrition"],
      trainingGoal: "Muscle Gain",
      weight: "13.2 lbs",
      servings: 40,
      flavors: ["White Chocolate", "Banana", "Vanilla Ice Cream"],
      costPrice: 21400,
      cashPrice: 29800,
      originalPrice: 33000,
      discountType: "fixed_lkr",
      discountValue: 3200,
      stock: 15,
      lowStockLimit: 5,
      highlightTag: null,
      coverImage: "/images/products/critical-mass.png",
      keyHighlights: ["UK Informed-Sport Tested Formula", "42g Protein + Complex Oats & Waxy Maize", "Added Digestive Enzymes & Chromium"],
      description: "Applied Nutrition UK professional mass gainer cleared via Air Cargo for guaranteed freshness.",
    },
    {
      slug: "muscletech-platinum-micronized-creatine",
      name: "Platinum 100% Micronized Creatine (400g)",
      sku: "AF-MT-CREAT-400G",
      barcode: "631656603194",
      categoryId: catMap["creatine"],
      brandId: brandMap["muscletech"],
      trainingGoal: "Strength & Power",
      weight: "400g",
      servings: 80,
      flavors: ["Unflavored"],
      costPrice: 8900,
      cashPrice: 14500,
      originalPrice: 16500,
      discountType: "fixed_lkr",
      discountValue: 2000,
      stock: 30,
      lowStockLimit: 8,
      highlightTag: "BEST SELLER",
      coverImage: "/images/products/platinum-creatine.png",
      keyHighlights: ["5g HPLC-Tested Micronized Creatine Monohydrate", "80 Full Servings per Tub", "Zero Fillers or Sugars"],
      description: "Ultra-pure micronized creatine monohydrate to maximize intramuscular ATP regeneration and explosive lifts.",
    },
    {
      slug: "cellucor-c4-ultimate-preworkout",
      name: "C4 Ultimate Extreme Pre-Workout (380g)",
      sku: "AF-CEL-C4ULT-380G",
      barcode: "842595111040",
      categoryId: catMap["pre-workout"],
      brandId: brandMap["cellucor"],
      trainingGoal: "Strength & Power",
      weight: "380g",
      servings: 40,
      flavors: ["Icy Blue Razz", "Fruit Punch", "Sour Batch Bros"],
      costPrice: 14800,
      cashPrice: 21900,
      originalPrice: 24000,
      discountType: "fixed_lkr",
      discountValue: 2100,
      stock: 16,
      lowStockLimit: 5,
      highlightTag: "NEW",
      coverImage: "/images/products/c4-ultimate.png",
      keyHighlights: ["300mg Caffeine + TeaCrine", "6g Citrulline Malate + 3.2g CarnoSyn Beta-Alanine", "Zero Sugar High-Stim Formula"],
      description: "Clinical-dose pre-workout built for extreme focus, vascular pumps, and high-volume training.",
    },
    {
      slug: "applied-nutrition-abe-pre-workout",
      name: "All Black Everything (ABE) Pre-Workout (315g)",
      sku: "AF-AN-ABE-315G",
      barcode: "5060469982906",
      categoryId: catMap["pre-workout"],
      brandId: brandMap["applied-nutrition"],
      trainingGoal: "Strength & Power",
      weight: "315g",
      servings: 30,
      flavors: ["Energy Ice", "Sour Apple", "Blue Lagoon"],
      costPrice: 12900,
      cashPrice: 18900,
      originalPrice: 21000,
      discountType: "fixed_lkr",
      discountValue: 2100,
      stock: 19,
      lowStockLimit: 5,
      highlightTag: "TOP RATED",
      coverImage: "/images/products/applied-abe.png",
      keyHighlights: ["UK #1 Selling Pre-Workout", "4g Citrulline + 3.25g Creatine + 2g Beta-Alanine", "Breathe Easy Menthol Formula"],
      description: "All Black Everything delivers relentless clean energy and focus with added B vitamins.",
    },
    {
      slug: "dymatize-all9-amino-full-spectrum",
      name: "All 9 Amino Full Spectrum BCAA + EAA (450g)",
      sku: "AF-DYM-ALL9-450G",
      barcode: "705016450113",
      categoryId: catMap["bcaa"],
      brandId: brandMap["dymatize"],
      trainingGoal: "Recovery",
      weight: "450g",
      servings: 30,
      flavors: ["Juicy Watermelon", "Orange Cranberry", "Fruit Fusion"],
      costPrice: 11800,
      cashPrice: 17500,
      originalPrice: 19500,
      discountType: "fixed_lkr",
      discountValue: 2000,
      stock: 14,
      lowStockLimit: 5,
      highlightTag: null,
      coverImage: "/images/products/dymatize-all9.png",
      keyHighlights: ["10g Essential Amino Acids (7.2g BCAAs)", "Includes Coconut Water Electrolytes", "B-Vitamin & Vitamin C Recovery Support"],
      description: "Complete 9 essential amino acid intra-workout blend for protein synthesis and hydration.",
    },
    {
      slug: "optimum-nutrition-amino-energy",
      name: "Essential Amino Energy + Electrolytes (270g)",
      sku: "AF-ON-AMINO-270G",
      barcode: "748927062335",
      categoryId: catMap["amino"],
      brandId: brandMap["optimum-nutrition"],
      trainingGoal: "Recovery",
      weight: "270g",
      servings: 30,
      flavors: ["Blue Raspberry", "Green Apple", "Watermelon"],
      costPrice: 11200,
      cashPrice: 16800,
      originalPrice: 18500,
      discountType: "fixed_lkr",
      discountValue: 1700,
      stock: 0,
      lowStockLimit: 5,
      highlightTag: null,
      coverImage: "/images/products/on-amino-energy.png",
      keyHighlights: ["5g Micronized Free-Form Amino Acids", "100mg Caffeine from Natural Sources", "Electrolyte Replenishment"],
      description: "Anytime amino energy boost with green tea and green coffee extracts.",
    },
    {
      slug: "optimum-nutrition-opti-men",
      name: "Opti-Men High Potency Daily Multivitamin",
      sku: "AF-ON-OPTIMEN-150",
      barcode: "748927029604",
      categoryId: catMap["multivitamins"],
      brandId: brandMap["optimum-nutrition"],
      trainingGoal: "Recovery",
      weight: "150 Tabs",
      servings: 50,
      flavors: ["Unflavored"],
      costPrice: 10200,
      cashPrice: 15200,
      originalPrice: 17000,
      discountType: "fixed_lkr",
      discountValue: 1800,
      stock: 22,
      lowStockLimit: 5,
      highlightTag: "BEST SELLER",
      coverImage: "/images/products/opti-men.png",
      keyHighlights: ["75+ Active Ingredients", "4 Performance-Focused Nutrient Blends", "1,000mg Free-Form Amino Acids"],
      description: "Comprehensive Nutrient Optimization System engineered specifically for active men.",
    },
  ];

  const prodMap: Record<string, string> = {};
  for (const p of productsSeed) {
    const statusCode =
      p.stock <= 0 ? "OUT_OF_STOCK" : p.stock <= p.lowStockLimit ? "LOW_STOCK" : "ACTIVE";
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    let createdId: string;
    if (existing) {
      createdId = existing.id;
    } else {
      const id = await generateNextId(prisma, ID_PREFIXES.PRODUCT);
      const created = await prisma.product.create({
        data: {
          id,
          slug: p.slug,
          name: p.name,
          sku: p.sku,
          barcode: p.barcode,
          categoryId: p.categoryId,
          brandId: p.brandId,
          trainingGoal: p.trainingGoal,
          weight: p.weight,
          servings: p.servings,
          flavors: p.flavors,
          costPrice: p.costPrice,
          cashPrice: p.cashPrice,
          originalPrice: p.originalPrice,
          discountType: p.discountType,
          discountValue: p.discountValue,
          stock: p.stock,
          lowStockLimit: p.lowStockLimit,
          statusId: gsMap[statusCode],
          highlightTag: p.highlightTag,
          keyHighlights: p.keyHighlights,
          coverImage: p.coverImage,
          galleryImages: [p.coverImage],
          description: p.description,
        },
      });
      createdId = created.id;

      await prisma.stockLog.create({
        data: {
          id: await generateNextId(prisma, ID_PREFIXES.STOCK_LOG),
          productId: createdId,
          previousStock: 0,
          change: p.stock,
          newStock: p.stock,
          reason: "INITIAL_STOCK",
          note: "Seeded Colombo 03 Vault Inventory",
          refId: "SEED-2026",
        },
      });
    }
    prodMap[p.slug] = createdId;
  }
  console.log(`  ✓ ${productsSeed.length} Products (LI-AF-001..011) & StockLogs seeded`);

  // ── 5. WATCHLIST & SAVED AI STACKS ────────────────────────────────────────
  const firstProdId = prodMap["optimum-nutrition-gold-standard-isolate"];
  const secondProdId = prodMap["dymatize-iso100-hydrolyzed-whey"];
  if (firstProdId) {
    const existingWl = await prisma.watchlistItem.findUnique({
      where: { userId_productId: { userId: customerUser.id, productId: firstProdId } },
    });
    if (!existingWl) {
      await prisma.watchlistItem.create({
        data: {
          id: await generateNextId(prisma, ID_PREFIXES.WATCHLIST),
          userId: customerUser.id,
          productId: firstProdId,
          statusId: gsMap["ACTIVE"],
        },
      });
    }
  }

  const existingStacks = await prisma.savedAiStack.count({ where: { userId: customerUser.id } });
  if (existingStacks === 0 && firstProdId && secondProdId) {
    await prisma.savedAiStack.create({
      data: {
        id: await generateNextId(prisma, ID_PREFIXES.SAVED_STACK),
        userId: customerUser.id,
        stackName: "Lean Muscle & Recovery Stack",
        goal: "Lean Cutting",
        timingSchedule: [
          { window: "Post-Workout", note: "1 scoop ISO100 within 30 mins" },
          { window: "Daily 5g", note: "1 scoop Micronized Creatine with water" },
        ],
        items: [
          { timing: "Post-Workout", productId: secondProdId, name: "ISO100 Hydrolyzed 100% Whey Isolate (5 lbs)", price: 34900 },
          { timing: "Daily 5g", productId: prodMap["muscletech-platinum-micronized-creatine"], name: "Platinum 100% Micronized Creatine (400g)", price: 14500 },
        ],
        totalLkr: 49400,
        statusId: gsMap["ACTIVE"],
      },
    });
  }

  // ── 6. QR BATCH CODES ─────────────────────────────────────────────────────
  const batchSeeds = [
    {
      code: "AF-ON-8842",
      productId: prodMap["optimum-nutrition-gold-standard-isolate"],
      lotNumber: "LOT# 094821-EXP28",
      manufacturer: "Glanbia Performance Nutrition, Aurora, IL, USA",
      countryOfOrigin: "United States of America",
      clearanceDetails: "Sri Lanka Customs · Colombo Port · Cleared Oct 2026",
      mfgDate: "August 2026",
      expiryDate: "August 2028",
      certificateRef: "COA-AF-ON-94821",
      labCoaUrl: "/verify?code=AF-ON-8842",
      proteinAssay: "100.8% of label claim (25.2g active protein per 25g serving)",
      heavyMetalsStatus: "PASS",
      microbialStatus: "PASS",
      labName: "Eurofins Scientific & AuraFit QA Bio-Analytical Lab",
      analystSignature: "Dr. H. M. Wickramasinghe, Lead Biochemist",
      testDate: "October 14, 2026",
      scanCount: 412,
      statusId: gsMap["ACTIVE"],
    },
    {
      code: "AF-MT-5190",
      productId: prodMap["applied-nutrition-critical-mass"],
      lotNumber: "LOT# 519022-EXP27",
      manufacturer: "Applied Nutrition Ltd, Liverpool, UK",
      countryOfOrigin: "United Kingdom",
      clearanceDetails: "Sri Lanka Customs · Air Cargo Osu Sala Approved · Nov 2026",
      mfgDate: "September 2026",
      expiryDate: "December 2027",
      certificateRef: "COA-AF-AN-51902",
      labCoaUrl: "/verify?code=AF-MT-5190",
      proteinAssay: "99.8% of label claim (54.9g active protein per 55g serving)",
      heavyMetalsStatus: "PASS",
      microbialStatus: "PASS",
      labName: "LGC Informed-Sport UK & AuraFit Verification Lab",
      analystSignature: "Marcus Vance, Quality Assurance Director",
      testDate: "November 02, 2026",
      scanCount: 198,
      statusId: gsMap["ACTIVE"],
    },
    {
      code: "AF-DY-1192",
      productId: prodMap["dymatize-iso100-hydrolyzed-whey"],
      lotNumber: "LOT# 011928-EXP27",
      manufacturer: "Dymatize Enterprises LLC, Dallas, TX, USA",
      countryOfOrigin: "United States of America",
      clearanceDetails: "Sri Lanka Customs · Colombo Port · Cleared Oct 2026",
      mfgDate: "July 2026",
      expiryDate: "October 2027",
      certificateRef: "COA-AF-DY-11928",
      labCoaUrl: "/verify?code=AF-DY-1192",
      proteinAssay: "100.2% hydrolyzed peptide purity",
      heavyMetalsStatus: "PASS",
      microbialStatus: "PASS",
      labName: "Informed-Choice USA & AuraFit QA Lab",
      analystSignature: "Dr. R. Senanayake, QA Chemist",
      testDate: "October 22, 2026",
      scanCount: 287,
      statusId: gsMap["ACTIVE"],
    },
  ];
  for (const b of batchSeeds) {
    const existing = await prisma.batchCode.findUnique({ where: { code: b.code } });
    if (!existing) {
      await prisma.batchCode.create({
        data: {
          id: await generateNextId(prisma, ID_PREFIXES.BATCH),
          ...b,
        },
      });
    }
  }
  console.log("  ✓ 3 QR BatchCodes (BCH-001..003) seeded");

  // ── 7. PARTNERS & PROMO CODES ─────────────────────────────────────────────
  const ensurePartner = async (data: {
    name: string;
    gymOrBusiness: string;
    email: string;
    phone: string;
    isLevelSystemEnabled: boolean;
    currentLevel: number;
    commissionTiers: object[];
    bankName?: string;
    accountName?: string;
    accountNumber?: string;
    branch?: string;
  }) => {
    const existing = await prisma.partner.findUnique({ where: { email: data.email } });
    if (existing) return existing;
    return prisma.partner.create({
      data: {
        id: await generateNextId(prisma, ID_PREFIXES.PARTNER),
        name: data.name,
        gymOrBusiness: data.gymOrBusiness,
        email: data.email,
        phone: data.phone,
        password: hashPassword("Coach@2026"),
        isLevelSystemEnabled: data.isLevelSystemEnabled,
        currentLevel: data.currentLevel,
        commissionTiers: data.commissionTiers,
        bankName: data.bankName ?? null,
        accountName: data.accountName ?? null,
        accountNumber: data.accountNumber ?? null,
        branch: data.branch ?? null,
        statusId: gsMap["ACTIVE"],
      },
    });
  };

  const vipPartner = await ensurePartner({
    name: "AuraFit VIP Club",
    gymOrBusiness: "Official AuraFit Flagship Member Code",
    email: "vip@aurafit.lk",
    phone: "+94 11 234 5678",
    isLevelSystemEnabled: false,
    currentLevel: 1,
    commissionTiers: [{ level: 1, salesTargetLkr: 0, cashbackValue: 0 }],
  });

  const kasunPartner = await ensurePartner({
    name: "Coach Kasun Wijesinghe",
    gymOrBusiness: "IronWorks Colombo 03",
    email: "coach@aurafit.lk",
    phone: "+94 77 512 8840",
    isLevelSystemEnabled: true,
    currentLevel: 1,
    commissionTiers: [
      { level: 1, salesTargetLkr: 0, cashbackValue: 5 },
      { level: 2, salesTargetLkr: 100000, cashbackValue: 8 },
      { level: 3, salesTargetLkr: 250000, cashbackValue: 10 },
    ],
    bankName: "Sampath Bank",
    accountName: "K. M. Kasun Wijesinghe",
    accountNumber: "100452889102",
    branch: "Colombo 03 — Kollupitiya",
  });

  const rohanPartner = await ensurePartner({
    name: "Rohan Fitness Studio",
    gymOrBusiness: "Negombo Performance Hub",
    email: "rohan@fitstudio.lk",
    phone: "+94 71 904 3311",
    isLevelSystemEnabled: false,
    currentLevel: 1,
    commissionTiers: [{ level: 1, salesTargetLkr: 0, cashbackValue: 1000 }],
    bankName: "Commercial Bank",
    accountName: "Rohan Fitness Studio (Pvt) Ltd",
    accountNumber: "8002914402",
    branch: "Negombo Main",
  });

  const ensurePromo = async (data: {
    code: string;
    partnerId: string;
    discountType: string;
    discountValue: number;
    cashbackType: string;
    cashbackValue: number;
    usageCount: number;
  }) => {
    const existing = await prisma.promoCode.findUnique({ where: { code: data.code } });
    if (existing) return existing;
    return prisma.promoCode.create({
      data: {
        id: await generateNextId(prisma, ID_PREFIXES.PROMO),
        ...data,
        statusId: gsMap["ACTIVE"],
      },
    });
  };

  const promoAura = await ensurePromo({
    code: "AURA10",
    partnerId: vipPartner.id,
    discountType: "PERCENTAGE",
    discountValue: 10,
    cashbackType: "PERCENTAGE",
    cashbackValue: 0,
    usageCount: 3,
  });

  const promoCoach10 = await ensurePromo({
    code: "COACH10",
    partnerId: kasunPartner.id,
    discountType: "PERCENTAGE",
    discountValue: 10,
    cashbackType: "PERCENTAGE",
    cashbackValue: 5,
    usageCount: 3,
  });

  const promoRohan = await ensurePromo({
    code: "ROHAN1500",
    partnerId: rohanPartner.id,
    discountType: "FIXED_LKR",
    discountValue: 1500,
    cashbackType: "FIXED_LKR",
    cashbackValue: 1000,
    usageCount: 2,
  });
  console.log(`  ✓ 3 Partners (PTR-001..003) & 3 PromoCodes (${promoAura.code}, ${promoCoach10.code}, ${promoRohan.code}) seeded`);

  // ── 8. ORDERS + ORDER ITEMS + ORDER STATUS HISTORY ────────────────────────
  const orderCount = await prisma.order.count();
  if (orderCount === 0) {
    const ord1Id = await generateNextId(prisma, ID_PREFIXES.ORDER);
    await prisma.order.create({
      data: {
        id: ord1Id,
        orderNumber: ord1Id,
        userId: customerUser.id,
        customerName: "Kasun Perera",
        customerPhone: "+94 77 123 4567",
        customerEmail: "athlete@aurafit.lk",
        deliveryAddress: "No. 45/2, Galle Road, Apartment 4B",
        city: "Kollupitiya",
        district: "Colombo",
        postalCode: "00300",
        deliveryNote: "Call upon arrival at gate; leave with security if unavailable.",
        paymentMethod: "KOKO_3X",
        paymentStatusId: payMap["KOKO_INSTALLMENT_ACTIVE"],
        orderStatusId: osMap["DELIVERED"],
        courierName: "PromptX Courier",
        waybillNumber: "PX-902841-LK",
        estimatedArrival: "Delivered Nov 22, 2026",
        promoCodeId: promoCoach10.id,
        subtotal: 32500,
        deliveryFee: 0,
        discountAmount: 3250,
        cashbackEarned: 1463,
        totalAmount: 31883,
        items: {
          create: [
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_ITEM),
              productId: prodMap["optimum-nutrition-gold-standard-isolate"],
              productName: "Gold Standard 100% Isolate (5 lbs)",
              flavor: "Double Rich Chocolate",
              weight: "5.0 lbs",
              quantity: 1,
              unitPrice: 32500,
              batchCode: "AF-ON-8842",
              isPacked: true,
            },
          ],
        },
        statusHistory: {
          create: [
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              toStatusId: osMap["ORDER_PLACED"],
              note: "Order received via KOKO 3x checkout.",
              location: "Colombo 03 Flagship Vault",
              updatedBy: "System",
            },
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              fromStatusId: osMap["ORDER_PLACED"],
              toStatusId: osMap["PACKED_QR_SEALED"],
              note: "Tamper-evident QR hologram AF-ON-8842 sealed.",
              location: "AuraFit QA Lab",
              updatedBy: "admin@aurafit.lk",
            },
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              fromStatusId: osMap["PACKED_QR_SEALED"],
              toStatusId: osMap["IN_TRANSIT"],
              note: "Handed over to PromptX Express Rider (PX-902841-LK).",
              location: "Colombo Sorting Hub",
              updatedBy: "admin@aurafit.lk",
            },
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              fromStatusId: osMap["IN_TRANSIT"],
              toStatusId: osMap["DELIVERED"],
              note: "Signed & received by Kasun Perera.",
              location: "Kollupitiya, Colombo 03",
              updatedBy: "PromptX Rider",
            },
          ],
        },
      },
    });

    const ord2Id = await generateNextId(prisma, ID_PREFIXES.ORDER);
    await prisma.order.create({
      data: {
        id: ord2Id,
        orderNumber: ord2Id,
        userId: customerUser.id,
        customerName: "Dilshan Jayawardena",
        customerPhone: "+94 71 884 2210",
        customerEmail: "dilshan.j@gmail.com",
        deliveryAddress: "No. 18, Peradeniya Road",
        city: "Kandy",
        district: "Kandy",
        postalCode: "20000",
        paymentMethod: "CARD",
        paymentStatusId: payMap["PAID"],
        orderStatusId: osMap["IN_TRANSIT"],
        courierName: "Domex",
        waybillNumber: "DMX-441820-LK",
        estimatedArrival: "Tomorrow by 4:00 PM",
        promoCodeId: promoCoach10.id,
        subtotal: 21900,
        deliveryFee: 450,
        discountAmount: 2190,
        cashbackEarned: 986,
        totalAmount: 20160,
        items: {
          create: [
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_ITEM),
              productId: prodMap["cellucor-c4-ultimate-preworkout"],
              productName: "C4 Ultimate Extreme Pre-Workout (380g)",
              flavor: "Icy Blue Razz",
              weight: "380g",
              quantity: 1,
              unitPrice: 21900,
              batchCode: "AF-CEL-7740",
              isPacked: true,
            },
          ],
        },
        statusHistory: {
          create: [
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              toStatusId: osMap["ORDER_PLACED"],
              note: "Visa card authorized.",
              location: "Colombo 03 Flagship Vault",
              updatedBy: "System",
            },
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              fromStatusId: osMap["ORDER_PLACED"],
              toStatusId: osMap["PACKED_QR_SEALED"],
              note: "Sealed & insulated for upcountry transit.",
              location: "AuraFit QA Lab",
              updatedBy: "admin@aurafit.lk",
            },
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              fromStatusId: osMap["PACKED_QR_SEALED"],
              toStatusId: osMap["IN_TRANSIT"],
              note: "Dispatched to Kandy via Domex (DMX-441820-LK).",
              location: "Kadawatha Expressway Hub",
              updatedBy: "admin@aurafit.lk",
            },
          ],
        },
      },
    });

    const ord3Id = await generateNextId(prisma, ID_PREFIXES.ORDER);
    await prisma.order.create({
      data: {
        id: ord3Id,
        orderNumber: ord3Id,
        customerName: "Nadeesha Fernando",
        customerPhone: "+94 76 309 1124",
        customerEmail: "nadeesha.f@gmail.com",
        deliveryAddress: "No. 102, Chilaw Road",
        city: "Negombo",
        district: "Gampaha",
        postalCode: "11500",
        deliveryNote: "Verify WhatsApp before rider arrival.",
        paymentMethod: "COD",
        paymentStatusId: payMap["PENDING"],
        orderStatusId: osMap["PACKED_QR_SEALED"],
        courierName: "Koombiyo Express",
        estimatedArrival: "Within 24 Hours",
        promoCodeId: promoRohan.id,
        subtotal: 29800,
        deliveryFee: 0,
        discountAmount: 1500,
        cashbackEarned: 1000,
        totalAmount: 28300,
        items: {
          create: [
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_ITEM),
              productId: prodMap["applied-nutrition-critical-mass"],
              productName: "Critical Mass Professional Weight Gainer (13.2 lbs)",
              flavor: "White Chocolate",
              weight: "13.2 lbs",
              quantity: 1,
              unitPrice: 29800,
              batchCode: "AF-MT-5190",
              isPacked: true,
            },
          ],
        },
        statusHistory: {
          create: [
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              toStatusId: osMap["ORDER_PLACED"],
              note: "COD order placed with promo ROHAN1500.",
              location: "Colombo 03 Flagship Vault",
              updatedBy: "System",
            },
            {
              id: await generateNextId(prisma, ID_PREFIXES.ORDER_HISTORY),
              fromStatusId: osMap["ORDER_PLACED"],
              toStatusId: osMap["PACKED_QR_SEALED"],
              note: "Batch AF-MT-5190 packed & QR sealed.",
              location: "AuraFit QA Lab",
              updatedBy: "admin@aurafit.lk",
            },
          ],
        },
      },
    });
  }
  console.log("  ✓ Sample Orders (ORD-2026-001..003) & OrderStatusHistory seeded");

  // ── 9. PAYOUTS & CONTACT MESSAGES ─────────────────────────────────────────
  const payoutCount = await prisma.cashbackPayout.count();
  if (payoutCount === 0) {
    const p1Id = await generateNextId(prisma, ID_PREFIXES.PAYOUT);
    await prisma.cashbackPayout.create({
      data: {
        id: p1Id,
        payoutRef: p1Id,
        partnerId: kasunPartner.id,
        amount: 1500,
        referenceNo: "Sampath Bank Transfer #SB-90214",
        statusId: payoutMap["PAID"],
        note: "Monthly affiliate settlement",
        paidAt: new Date("2026-11-26T10:30:00Z"),
      },
    });

    const p2Id = await generateNextId(prisma, ID_PREFIXES.PAYOUT);
    await prisma.cashbackPayout.create({
      data: {
        id: p2Id,
        payoutRef: p2Id,
        partnerId: rohanPartner.id,
        amount: 2000,
        referenceNo: "Commercial Bank SLIPS #CB-7712",
        statusId: payoutMap["PAID"],
        note: "Negombo Hub affiliate settlement",
        paidAt: new Date("2026-11-20T14:15:00Z"),
      },
    });
  }

  const msgCount = await prisma.contactMessage.count();
  if (msgCount === 0) {
    const m1Id = await generateNextId(prisma, ID_PREFIXES.CONTACT_MSG);
    await prisma.contactMessage.create({
      data: {
        id: m1Id,
        ticketId: "TKT-2026-001",
        category: "QR Batch Verification",
        name: "Sahan Jayawardena",
        email: "sahan.j@gmail.com",
        phone: "+94 77 889 1029",
        orderId: "ORD-2026-001",
        isPartnerTicket: false,
        subject: "Gold Standard Isolate Batch Assay Query",
        message: "Hi team, I scanned AF-ON-8842 and received the COA. Can I also download a stamped copy for my coach?",
        statusId: ticketMap["NEW"],
      },
    });

    const m2Id = await generateNextId(prisma, ID_PREFIXES.CONTACT_MSG);
    await prisma.contactMessage.create({
      data: {
        id: m2Id,
        ticketId: "TKT-2026-002",
        category: "Partner / Coach Inquiry",
        name: "Coach Kasun Wijesinghe",
        email: "coach@aurafit.lk",
        phone: "+94 77 512 8840",
        isPartnerTicket: true,
        promoCode: "COACH10",
        subject: "Request Gym Posters / QR Standee",
        message: "Need 2x A3 acrylic QR standees with my COACH10 code for IronWorks Colombo 03 reception desk.",
        statusId: ticketMap["IN_PROGRESS"],
        adminReply: "Printing approved! Our Colombo 03 rider will drop off the standees tomorrow morning.",
      },
    });
  }

  // ── 10. INITIAL POS SALE ──────────────────────────────────────────────────
  const posCount = await prisma.posSale.count();
  if (posCount === 0) {
    const posId = await generateNextId(prisma, ID_PREFIXES.POS_SALE);
    await prisma.posSale.create({
      data: {
        id: posId,
        invoiceNumber: posId,
        cashierId: cashierUser.id,
        customerName: "Kasun Perera",
        customerPhone: "+94 77 123 4567",
        city: "Colombo 03",
        orderSource: "Walk-In Store",
        paymentMethod: "Card",
        paymentStatusId: payMap["PAID"],
        statusId: gsMap["ACTIVE"],
        subtotal: 47000,
        discountAmount: 0,
        totalAmount: 47000,
        items: {
          create: [
            {
              id: await generateNextId(prisma, ID_PREFIXES.POS_ITEM),
              productId: prodMap["optimum-nutrition-gold-standard-isolate"],
              productName: "Gold Standard 100% Isolate (5 lbs)",
              flavor: "Double Rich Chocolate",
              quantity: 1,
              unitPrice: 32500,
            },
            {
              id: await generateNextId(prisma, ID_PREFIXES.POS_ITEM),
              productId: prodMap["muscletech-platinum-micronized-creatine"],
              productName: "Platinum 100% Micronized Creatine (400g)",
              flavor: "Unflavored",
              quantity: 1,
              unitPrice: 14500,
            },
          ],
        },
      },
    });
  }

  console.log("✅ Complete relational seed with short sequential IDs finished!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
