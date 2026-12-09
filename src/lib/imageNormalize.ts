"use client";

/**
 * Trims empty transparent margins around a subject (alpha > 15) and redraws it
 * centered inside a uniform `targetSize x targetSize` transparent PNG canvas.
 */
export async function normalizeTransparentArtwork(
  blob: Blob,
  targetSize = 400,
  paddingRatio = 0.05
): Promise<Blob> {
  if (typeof window === "undefined") return blob;

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to load artwork for normalization"));
      img.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return blob;

    const scanCanvas = document.createElement("canvas");
    scanCanvas.width = srcW;
    scanCanvas.height = srcH;
    const scanCtx = scanCanvas.getContext("2d");
    if (!scanCtx) return blob;

    scanCtx.drawImage(img, 0, 0, srcW, srcH);
    const { data } = scanCtx.getImageData(0, 0, srcW, srcH);

    let minX = srcW;
    let minY = srcH;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < srcH; y++) {
      const rowOffset = y * srcW * 4;
      for (let x = 0; x < srcW; x++) {
        const alpha = data[rowOffset + x * 4 + 3];
        if (alpha > 15) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    // If image is completely transparent, return original
    if (maxX < minX || maxY < minY) return blob;

    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = targetSize;
    outCanvas.height = targetSize;
    const outCtx = outCanvas.getContext("2d");
    if (!outCtx) return blob;

    const maxDrawSize = targetSize * (1 - paddingRatio * 2);
    const scale = Math.min(maxDrawSize / cropW, maxDrawSize / cropH);
    const drawW = Math.round(cropW * scale);
    const drawH = Math.round(cropH * scale);
    const drawX = Math.round((targetSize - drawW) / 2);
    const drawY = Math.round((targetSize - drawH) / 2);

    outCtx.drawImage(scanCanvas, minX, minY, cropW, cropH, drawX, drawY, drawW, drawH);

    const normalized = await new Promise<Blob | null>((resolve) =>
      outCanvas.toBlob((b) => resolve(b), "image/png", 0.95)
    );
    return normalized ?? blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
