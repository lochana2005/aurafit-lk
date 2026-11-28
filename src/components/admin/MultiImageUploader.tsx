"use client";

import React, { useRef, useState } from "react";
import { Upload, Plus, X, Package } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface MultiImageUploaderProps {
  label: string;
  images: string[];
  maxImages?: number;
  onChange: (next: string[]) => void;
}

export default function MultiImageUploader({
  label,
  images,
  maxImages = 5,
  onChange,
}: MultiImageUploaderProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [failedMap, setFailedMap] = useState<Record<string, boolean>>({});

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, maxImages - images.length);
    if (remaining === 0) {
      showToast({
        type: "error",
        title: `Max ${maxImages} Photos`,
        subtitle: "Remove an existing photo before adding more.",
      });
      return;
    }

    const validFiles = Array.from(files)
      .filter((f) =>
        ["image/png", "image/jpeg", "image/webp"].includes(f.type)
      )
      .slice(0, remaining);

    if (validFiles.length === 0) {
      showToast({
        type: "error",
        title: "Unsupported Format",
        subtitle: "Use PNG, JPEG, or WebP images.",
      });
      return;
    }

    const objectUrls = validFiles.map((file) => URL.createObjectURL(file));
    onChange([...images, ...objectUrls]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAddUrl = () => {
    const cleaned = urlInput.trim();
    if (!cleaned || images.length >= maxImages) return;
    onChange([...images, cleaned]);
    setUrlInput("");
  };

  const handleSetCover = (idx: number) => {
    if (idx === 0) return;
    const next = [...images];
    const [picked] = next.splice(idx, 1);
    onChange([picked, ...next]);
  };

  const handleRemove = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
          {label} ({images.length}/{maxImages})
        </label>
        <span className="text-[10px] text-zinc-500">
          Click thumbnail to set Cover
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => handleFilesSelected(e.target.files)}
        className="hidden"
      />

      {/* Upload + URL Paste Row */}
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={images.length >= maxImages}
          className="px-3.5 py-2 rounded-xl bg-[#16161C] border border-dashed border-[#d4af37]/45 text-xs font-bold uppercase tracking-wider text-[#d4af37] hover:bg-[#d4af37]/10 disabled:opacity-40 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Photos</span>
        </button>

        <div className="flex-1 flex gap-1.5">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Paste image URL..."
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#16161C] border border-white/10 text-xs font-mono text-zinc-300 focus:outline-none focus:border-[#d4af37]"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            disabled={!urlInput.trim() || images.length >= maxImages}
            className="px-3 py-2 rounded-xl bg-[#16161C] border border-white/12 text-xs font-bold text-zinc-200 hover:border-[#d4af37]/45 disabled:opacity-40 inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Horizontal Thumbnail Strip */}
      {images.length > 0 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {images.map((src, idx) => {
            const isCover = idx === 0;
            const isFailed = Boolean(failedMap[src]);

            return (
              <div
                key={`${src}-${idx}`}
                onClick={() => handleSetCover(idx)}
                className={`relative w-16 h-16 rounded-xl bg-[#09090B] border shrink-0 overflow-hidden cursor-pointer transition-all group ${
                  isCover
                    ? "border-[#d4af37] ring-1 ring-[#d4af37]/40"
                    : "border-white/10 hover:border-white/30"
                }`}
              >
                {isFailed ? (
                  <div className="w-full h-full flex items-center justify-center text-[#d4af37]/60">
                    <Package className="w-5 h-5" />
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={src}
                    alt={`Upload ${idx + 1}`}
                    onError={() =>
                      setFailedMap((prev) => ({ ...prev, [src]: true }))
                    }
                    className="w-full h-full object-contain p-1"
                  />
                )}

                {isCover && (
                  <span className="absolute bottom-0.5 left-0.5 px-1.5 py-0.5 rounded bg-[#d4af37] text-[#09090B] text-[8px] font-black uppercase leading-none">
                    COVER
                  </span>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(idx);
                  }}
                  aria-label="Remove photo"
                  className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-zinc-300 hover:text-red-400 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
