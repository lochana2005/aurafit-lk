"use client";

const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 0.85;

async function compressImageToBlob(file: File): Promise<Blob> {
  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width >= height) {
          height = Math.round((height * MAX_DIMENSION) / width);
          width = MAX_DIMENSION;
        } else {
          width = Math.round((width * MAX_DIMENSION) / height);
          height = MAX_DIMENSION;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const outputType =
        file.type === "image/png" || file.type === "image/webp"
          ? "image/webp"
          : "image/jpeg";

      canvas.toBlob(
        (blob) => {
          resolve(blob ?? file);
        },
        outputType,
        JPEG_QUALITY
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Resizes/compresses an image client-side (max 1400px, quality 0.85)
 * and uploads it via `/api/upload` to Cloudinary (or data-URL fallback).
 */
export async function uploadImageFile(
  file: File,
  folder = "lironfit"
): Promise<string> {
  const compressed = await compressImageToBlob(file);
  const uploadFile = new File(
    [compressed],
    file.name.replace(/\.[^.]+$/, ".webp"),
    { type: compressed.type || "image/webp" }
  );

  const formData = new FormData();
  formData.append("file", uploadFile);
  formData.append("folder", folder);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok || !data.url) {
    throw new Error(data.error || "Image upload failed.");
  }

  return data.url as string;
}
