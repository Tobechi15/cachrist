import type { MediaItem, MediaType } from "@/lib/types";

export type ToastTone = "success" | "error" | "info";

export function toast(message: string, tone: ToastTone = "success"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("cachrist:toast", { detail: { message, tone } }));
}

async function loadBitmap(file: File): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        close: () => bitmap.close(),
      };
    } catch {
      // fall through to HTMLImageElement
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not read this image."));
      image.src = url;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      close: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

async function prepareImage(file: File, maxDimension: number): Promise<{ blob: Blob; width: number; height: number; name: string }> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (!["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"].includes(file.type)) {
    throw new Error("Unsupported image format. Use JPG, PNG, WebP, AVIF or GIF.");
  }
  if (file.size > 25 * 1024 * 1024) throw new Error("Image is larger than 25 MB. Choose a smaller file.");

  const source = await loadBitmap(file);
  try {
    const scale = Math.min(1, maxDimension / Math.max(source.width, source.height));
    const width = Math.max(1, Math.round(source.width * scale));
    const height = Math.max(1, Math.round(source.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser could not process this image.");
    ctx.imageSmoothingQuality = "high";
    source.draw(ctx, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
    if (!blob) throw new Error("Could not compress this image. Try another file.");
    const ext = blob.type === "image/png" ? ".png" : blob.type === "image/webp" ? ".webp" : ".jpg";
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    return { blob, width, height, name: `${base}${ext}` };
  } finally {
    source.close();
  }
}

export async function uploadImage(
  file: File,
  type: MediaType,
  options: { maxDimension?: number; onProgress?: (label: string) => void } = {},
): Promise<MediaItem> {
  options.onProgress?.("Optimising image…");
  const prepared = await prepareImage(file, options.maxDimension ?? 1600);
  options.onProgress?.("Uploading to storage…");

  const form = new FormData();
  form.append("file", new File([prepared.blob], prepared.name, { type: prepared.blob.type }));
  form.append("type", type);
  form.append("width", String(prepared.width));
  form.append("height", String(prepared.height));
  form.append("name", prepared.name);

  let response: Response;
  try {
    response = await fetch("/api/upload", { method: "POST", body: form });
  } catch {
    throw new Error("Network error while uploading. Check your connection and try again.");
  }
  const payload = (await response.json().catch(() => ({}))) as { item?: MediaItem; error?: string };
  if (!response.ok || !payload.item) {
    throw new Error(payload.error || "Upload failed. Please try again.");
  }
  return payload.item;
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
