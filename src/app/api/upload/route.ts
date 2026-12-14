import crypto from "crypto";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");
    const folder =
      typeof folderRaw === "string" && folderRaw.trim()
        ? folderRaw.trim()
        : "lironfit";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (cloudName && apiKey && apiSecret) {
      const fileHash = crypto
        .createHash("sha256")
        .update(buffer)
        .digest("hex")
        .slice(0, 20);
      const publicId = `img_${fileHash}`;
      const overwrite = "true";
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const transformation = "f_auto,q_auto";
      // Cloudinary signature requires parameters sorted alphabetically
      const signatureBase = `folder=${folder}&overwrite=${overwrite}&public_id=${publicId}&timestamp=${timestamp}&transformation=${transformation}${apiSecret}`;
      const signature = crypto
        .createHash("sha1")
        .update(signatureBase)
        .digest("hex");

      const cloudForm = new FormData();
      cloudForm.append("file", file);
      cloudForm.append("api_key", apiKey);
      cloudForm.append("timestamp", timestamp);
      cloudForm.append("folder", folder);
      cloudForm.append("public_id", publicId);
      cloudForm.append("overwrite", overwrite);
      cloudForm.append("transformation", transformation);
      cloudForm.append("signature", signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: cloudForm,
        }
      );

      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.secure_url) {
        return NextResponse.json(
          {
            error:
              uploadData?.error?.message ||
              "Cloudinary image upload failed.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({ url: uploadData.secure_url });
    }

    // Local testing fallback when Cloudinary env keys are not configured yet
    const base64 = buffer.toString("base64");
    const mime = file.type || "image/jpeg";
    return NextResponse.json({
      url: `data:${mime};base64,${base64}`,
      fallback: true,
    });
  } catch (error) {
    console.error("[POST /api/upload] Error:", error);
    return NextResponse.json(
      { error: "Failed to upload image." },
      { status: 500 }
    );
  }
}
