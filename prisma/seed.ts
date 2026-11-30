import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding AuraFit DB...");

  // ── 1. Categories ──────────────────────────────────────────────────────────
  const categoryData = [
    { name: "Whey Protein",   slug: "whey-protein",   tagline: "Pure muscle-building fuel",         sortOrder: 1 },
    { name: "Mass Gainer",    slug: "mass-gainer",    tagline: "Serious size & calories",            sortOrder: 2 },
    { name: "Creatine",       slug: "creatine",       tagline: "Explosive strength & power",         sortOrder: 3 },
    { name: "Pre Workout",    slug: "pre-workout",    tagline: "Ignite every training session",      sortOrder: 4 },
    { name: "BCAA",           slug: "bcaa",           tagline: "Intra-workout recovery",             sortOrder: 5 },
    { name: "Amino",          slug: "amino",          tagline: "Complete amino acid profiles",       sortOrder: 6 },
    { name: "Fat Burner",     slug: "fat-burner",     tagline: "Thermogenic lean shred support",    sortOrder: 7 },
    { name: "Multivitamins",  slug: "multivitamins",  tagline: "Daily micronutrient foundation",    sortOrder: 8 },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const record = await prisma.category.upsert({
      where:  { slug: cat.slug },
      update: { name: cat.name, tagline: cat.tagline, sortOrder: cat.sortOrder },
      create: { ...cat, isActive: true },
    });
    categories[cat.slug] = record.id;
    console.log(`  ✓ Category: ${cat.name}`);
  }

  // ── 2. Brands ──────────────────────────────────────────────────────────────
  const brandData = [
    { name: "Optimum Nutrition", slug: "optimum-nutrition", originCountry: "USA" },
    { name: "Dymatize",          slug: "dymatize",          originCountry: "USA" },
    { name: "MuscleTech",        slug: "muscletech",        originCountry: "Canada" },
    { name: "Applied Nutrition", slug: "applied-nutrition", originCountry: "UK"  },
    { name: "Ronnie Coleman",    slug: "ronnie-coleman",    originCountry: "USA" },
    { name: "Cellucor",          slug: "cellucor",          originCountry: "USA" },
  ];

  const brands: Record<string, string> = {};
  for (const brand of brandData) {
    const record = await prisma.brand.upsert({
      where:  { slug: brand.slug },
      update: { name: brand.name, originCountry: brand.originCountry },
      create: { ...brand, isActive: true },
    });
    brands[brand.slug] = record.id;
    console.log(`  ✓ Brand: ${brand.name}`);
  }

  // ── 3. Seed Products ───────────────────────────────────────────────────────
  const productData = [
    {
      slug:         "gold-standard-100-whey-5lb",
      name:         "Gold Standard 100% Whey (5 lbs)",
      sku:          "AF-ON-WHEY-5LB",
      categoryId:   categories["whey-protein"],
      brandId:      brands["optimum-nutrition"],
      trainingGoal: "Muscle Gain",
      weight:       "5.0 lbs",
      servings:     74,
      flavors:      ["Double Rich Chocolate", "Vanilla Ice Cream", "Strawberry Banana"],
      costPrice:    23400,
      cashPrice:    32500,
      originalPrice:36500,
      stock:        24,
      lowStockLimit:5,
      highlightTag: "BEST SELLER",
      coverImage:   "/images/products/gold-standard-whey.png",
      galleryImages:[""],
      description:  "Laboratory-verified authentic Gold Standard Whey imported directly from Optimum Nutrition USA. 24g protein per serving.",
      isActive:     true,
    },
    {
      slug:         "dymatize-iso100-hydrolyzed-5lb",
      name:         "ISO100 Hydrolyzed Whey Isolate (5 lbs)",
      sku:          "AF-DYM-ISO100-5LB",
      categoryId:   categories["whey-protein"],
      brandId:      brands["dymatize"],
      trainingGoal: "Lean Cutting",
      weight:       "5.0 lbs",
      servings:     76,
      flavors:      ["Gourmet Chocolate", "Cookies & Cream", "Fruity Pebbles"],
      costPrice:    26800,
      cashPrice:    36900,
      originalPrice:41000,
      stock:        18,
      lowStockLimit:4,
      highlightTag: "TOP RATED",
      coverImage:   "/images/products/dymatize-iso100.png",
      galleryImages:[""],
      description:  "Hydrolyzed whey protein isolate for ultra-fast absorption. Zero lactose, gluten free.",
      isActive:     true,
    },
    {
      slug:         "on-serious-mass-12lb",
      name:         "Serious Mass Gainer (12 lbs)",
      sku:          "AF-ON-SMASS-12LB",
      categoryId:   categories["mass-gainer"],
      brandId:      brands["optimum-nutrition"],
      trainingGoal: "Muscle Gain",
      weight:       "12.0 lbs",
      servings:     16,
      flavors:      ["Chocolate", "Vanilla", "Banana"],
      costPrice:    28500,
      cashPrice:    39900,
      originalPrice:45000,
      stock:        12,
      lowStockLimit:3,
      highlightTag: "NEW",
      coverImage:   "/images/products/serious-mass.png",
      galleryImages:[""],
      description:  "1,250 calories per serving with 50g protein. The ultimate mass building formula.",
      isActive:     true,
    },
    {
      slug:         "muscletech-platinum-creatine-400g",
      name:         "Platinum 100% Creatine (400g)",
      sku:          "AF-MT-CREAT-400G",
      categoryId:   categories["creatine"],
      brandId:      brands["muscletech"],
      trainingGoal: "Strength & Power",
      weight:       "400g",
      servings:     80,
      flavors:      ["Unflavored"],
      costPrice:    7800,
      cashPrice:    12500,
      originalPrice:14500,
      stock:        30,
      lowStockLimit:8,
      highlightTag: "VERIFIED ORIGINAL",
      coverImage:   "/images/products/muscletech-creatine.png",
      galleryImages:[""],
      description:  "HPLC-tested ultra-pure micronized creatine monohydrate for maximum strength gains.",
      isActive:     true,
    },
    {
      slug:         "cellucor-c4-original-pre-workout-390g",
      name:         "C4 Original Pre Workout (390g)",
      sku:          "AF-CEL-C4-390G",
      categoryId:   categories["pre-workout"],
      brandId:      brands["cellucor"],
      trainingGoal: "Strength & Power",
      weight:       "390g",
      servings:     60,
      flavors:      ["Fruit Punch", "Watermelon", "Pink Lemonade", "Blue Raspberry"],
      costPrice:    11200,
      cashPrice:    17500,
      originalPrice:21000,
      stock:        20,
      lowStockLimit:5,
      highlightTag: "BEST SELLER",
      coverImage:   "/images/products/c4-pre-workout.png",
      galleryImages:[""],
      description:  "America's #1 selling pre-workout brand. Explosive energy, pumps and performance.",
      isActive:     true,
    },
  ];

  for (const prod of productData) {
    const { galleryImages, ...rest } = prod;
    const created = await prisma.product.upsert({
      where:  { slug: prod.slug },
      update: { cashPrice: prod.cashPrice, stock: prod.stock },
      create: {
        ...rest,
        flavors:      JSON.stringify(prod.flavors),
        galleryImages:JSON.stringify(galleryImages),
      },
    });

    // Create initial stock log only if creating (not updating)
    const existing = await prisma.stockLog.findFirst({ where: { productId: created.id, reason: "INITIAL_STOCK" } });
    if (!existing) {
      await prisma.stockLog.create({
        data: {
          productId: created.id,
          change:    prod.stock,
          reason:    "INITIAL_STOCK",
          refId:     "SEED",
        },
      });
    }
    console.log(`  ✓ Product: ${prod.name}`);
  }

  console.log("\n✅ Seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
