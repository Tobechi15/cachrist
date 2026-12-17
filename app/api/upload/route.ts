import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionAdmin } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { formatBytes, MEDIA_TYPE_FOLDER } from "@/lib/format";
import { deleteObject, uploadObject } from "@/lib/s3";
import type { MediaType } from "@/lib/types";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const ALLOWED_MEDIA_TYPES: MediaType[] = ["product", "category", "banner", "branding", "other"];

export async function POST(request: Request) {
  const admin = await getSessionAdmin();
  if (!admin) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });

  let uploadedKey: string | null = null;
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ error: "Unsupported image format. Use JPG, PNG, WebP, AVIF or GIF." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Image is larger than 10 MB. Choose a smaller file." }, { status: 400 });
    }

    const rawType = String(form.get("type") ?? "other") as MediaType;
    const type = ALLOWED_MEDIA_TYPES.includes(rawType) ? rawType : "other";
    const width = Math.max(0, Math.trunc(Number(form.get("width")) || 0));
    const height = Math.max(0, Math.trunc(Number(form.get("height")) || 0));
    const originalName = String(form.get("name") || file.name || "image.jpg").slice(0, 200);

    const buf = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadObject({
      body: new Uint8Array(buf),
      contentType: file.type,
      folder: MEDIA_TYPE_FOLDER[type],
      originalName,
    });
    uploadedKey = uploaded.key;

    await ensureDatabase();
    const sql = getSql();
    const id = `med-${randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const item = {
      id,
      name: originalName,
      url: uploaded.url,
      key: uploaded.key,
      type,
      sizeLabel: formatBytes(buf.byteLength),
      width,
      height,
      createdAt: now,
    };
    await sql`
      INSERT INTO media (id, name, url, key, type, size_label, width, height, created_at)
      VALUES (${item.id}, ${item.name}, ${item.url}, ${item.key}, ${item.type}, ${item.sizeLabel}, ${item.width}, ${item.height}, ${item.createdAt})`;

    return NextResponse.json({ ok: true, item });
  } catch (error) {
    if (uploadedKey) {
      try {
        await deleteObject(uploadedKey);
      } catch (cleanupError) {
        console.error("Upload cleanup failed", cleanupError);
      }
    }
    console.error("Media upload failed", error);
    const message = error instanceof Error ? error.message : "";
    if (message.includes("not configured")) {
      return NextResponse.json({ error: message }, { status: 503 });
    }
    return NextResponse.json({ error: "Upload failed. Check your object storage settings and try again." }, { status: 500 });
  }
}
