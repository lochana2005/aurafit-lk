import { NextResponse } from "next/server";

interface ScanRequestBody {
  image?: unknown;
  categories?: unknown;
  brands?: unknown;
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in .env" },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as ScanRequestBody;
    const rawImage = typeof body.image === "string" ? body.image.trim() : "";

    if (!rawImage) {
      return NextResponse.json(
        { error: "An image URL or Base64 data URL is required." },
        { status: 400 }
      );
    }

    let mimeType = "image/jpeg";
    let base64Data = "";

    if (rawImage.startsWith("data:image/")) {
      const match = rawImage.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json(
          { error: "Invalid Base64 image format." },
          { status: 400 }
        );
      }
      mimeType = match[1];
      base64Data = match[2];
    } else if (rawImage.startsWith("https://") || rawImage.startsWith("http://")) {
      const imgRes = await fetch(rawImage);
      if (!imgRes.ok) {
        return NextResponse.json(
          { error: "Failed to fetch image from URL for scanning." },
          { status: 400 }
        );
      }
      mimeType = imgRes.headers.get("content-type")?.split(";")[0] || "image/jpeg";
      const arrBuf = await imgRes.arrayBuffer();
      base64Data = Buffer.from(arrBuf).toString("base64");
    } else {
      return NextResponse.json(
        { error: "Unsupported image format. Provide a data URL or https URL." },
        { status: 400 }
      );
    }

    const categories = Array.isArray(body.categories)
      ? body.categories.filter((c): c is string => typeof c === "string")
      : [];
    const brands = Array.isArray(body.brands)
      ? body.brands.filter((b): b is string => typeof b === "string")
      : [];

    const prompt = `You are a sports nutrition product specialist for LironFit.lk in Sri Lanka.
Inspect this supplement packaging/label image and extract structured JSON with these exact keys:
- "title": full commercial product name including weight/size if visible (e.g. "Ronnie Coleman King Mass XL (20 lbs)")
- "brandName": manufacturer/brand name${brands.length ? ` (prefer matching one of: ${brands.join(", ")})` : ""}
- "categoryName": supplement category${categories.length ? ` (prefer matching one of: ${categories.join(", ")})` : ' (e.g. "Whey Protein", "Mass Gainer", "Creatine", "Pre Workout", "BCAA", "Amino", "Fat Burner", "Multivitamins")'}
- "trainingGoal": strictly one of "Muscle Gain", "Weight Loss", "Strength & Power", "Endurance", "Recovery", "Daily Wellness"
- "weight": net weight string if visible (e.g. "5 lbs", "20 lbs", "300g")
- "servings": servings string if visible (e.g. "60 Servings")
- "flavors": array of visible or primary flavors (e.g. ["Double Rich Chocolate"])
- "description": 2-3 crisp, persuasive sentences tailored for Sri Lankan athletes on LironFit.lk
- "keyBenefits": array of exactly 4 concise, high-impact bullet points highlighting protein/calorie/amino profile and performance benefits`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) {
      return NextResponse.json(
        {
          error:
            geminiData?.error?.message ||
            "Gemini Vision failed to analyze this image.",
        },
        { status: 502 }
      );
    }

    const rawText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);

    return NextResponse.json({
      title: typeof parsed.title === "string" ? parsed.title : "",
      brandName: typeof parsed.brandName === "string" ? parsed.brandName : "",
      categoryName:
        typeof parsed.categoryName === "string" ? parsed.categoryName : "",
      trainingGoal:
        typeof parsed.trainingGoal === "string"
          ? parsed.trainingGoal
          : "Muscle Gain",
      weight: typeof parsed.weight === "string" ? parsed.weight : "",
      servings: typeof parsed.servings === "string" ? parsed.servings : "",
      flavors: Array.isArray(parsed.flavors) ? parsed.flavors : [],
      description:
        typeof parsed.description === "string" ? parsed.description : "",
      keyBenefits: Array.isArray(parsed.keyBenefits) ? parsed.keyBenefits : [],
    });
  } catch (error) {
    console.error("[POST /api/ai/scan-product] Error:", error);
    return NextResponse.json(
      { error: "Unable to scan supplement label right now." },
      { status: 500 }
    );
  }
}
