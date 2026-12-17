"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { slugify } from "@/lib/format";
import { sanitizeRichText } from "@/lib/rich-text";
import type { ActionResult, ProductInput, ProductStatus, Specification } from "@/lib/types";

type Row = Record<string, unknown>;

function text(value: unknown, max = 5000): string {
  return String(value ?? "").trim().slice(0, max);
}

function cleanNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function failure(error: unknown, fallback: string): ActionResult<never> {
  console.error(fallback, error);
  const message = error instanceof Error ? error.message : "";
  if (message.includes("not configured")) return { ok: false, error: message };
  return { ok: false, error: fallback };
}

async function uniqueProductSlug(base: string, excludeId: string): Promise<string> {
  const sql = getSql();
  const root = slugify(base) || `product-${Date.now()}`;
  let candidate = root;
  for (let i = 2; i < 200; i += 1) {
    const rows = (await sql`SELECT id FROM products WHERE slug = ${candidate} AND id <> ${excludeId} LIMIT 1`) as Row[];
    if (!rows[0]) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${randomUUID().slice(0, 6)}`;
}

async function uniqueSku(base: string, excludeId: string): Promise<string> {
  const sql = getSql();
  const root = base.trim().slice(0, 40) || `CAC-${Date.now()}`;
  let candidate = root;
  for (let i = 2; i < 200; i += 1) {
    const rows = (await sql`SELECT id FROM products WHERE lower(sku) = lower(${candidate}) AND id <> ${excludeId} LIMIT 1`) as Row[];
    if (!rows[0]) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${randomUUID().slice(0, 4)}`;
}

function sanitizeSpecs(value: unknown): Specification[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const entry = (item ?? {}) as Record<string, unknown>;
      return { key: text(entry.key, 80), value: text(entry.value, 300) };
    })
    .filter((item) => item.key.length > 0);
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function saveProduct(
  id: string | null,
  input: ProductInput,
  intent: "draft" | "published",
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();

    const name = text(input.name, 180);
    const sku = text(input.sku, 60);
    const categoryId = text(input.categoryId, 80);
    const priceType = input.priceType === "fixed" ? "fixed" : "request";
    const currency = input.currency === "USD" ? "USD" : "NGN";
    const availability = ["in_stock", "low_stock", "out_of_stock", "made_to_order"].includes(input.availability)
      ? input.availability
      : "in_stock";
    const status: ProductStatus = intent === "published" ? "published" : "draft";

    if (!name) return { ok: false, error: "Product name is required." };
    if (!sku) return { ok: false, error: "Product reference / SKU is required." };
    if (!categoryId) return { ok: false, error: "Choose a category for this product." };

    const categoryRows = (await sql`SELECT id FROM categories WHERE id = ${categoryId} LIMIT 1`) as Row[];
    if (!categoryRows[0]) return { ok: false, error: "The selected category no longer exists." };

    let price: number | null = null;
    let previousPrice: number | null = null;
    if (priceType === "fixed") {
      price = cleanNumber(input.price);
      previousPrice = cleanNumber(input.previousPrice);
      if (intent === "published" && (price === null || price <= 0)) {
        return { ok: false, error: "Enter a price greater than zero, or switch Pricing Type to Request Price before publishing." };
      }
      if (price !== null && price < 0) return { ok: false, error: "Price cannot be negative." };
      if (previousPrice !== null && previousPrice < 0) return { ok: false, error: "Previous price cannot be negative." };
    }

    const existingId = id ?? "";
    const slug = await uniqueProductSlug(text(input.slug, 120) || name, existingId);
    const finalSku = await uniqueSku(sku, existingId);
    if (finalSku.toLowerCase() !== sku.toLowerCase()) {
      return { ok: false, error: `SKU “${sku}” is already used by another product.` };
    }

    const gallery = Array.isArray(input.gallery) ? input.gallery.map((url) => text(url, 1000)).filter(Boolean) : [];
    const specs = sanitizeSpecs(input.specs);
    const shortDescription = text(input.shortDescription, 400);
    const description = sanitizeRichText(input.description, 14000);
    const image = text(input.image, 1000);
    const now = new Date().toISOString();

    if (id) {
      const existing = (await sql`SELECT id FROM products WHERE id = ${id} LIMIT 1`) as Row[];
      if (!existing[0]) return { ok: false, error: "Product not found." };
      await sql`
        UPDATE products SET
          name = ${name}, slug = ${slug}, sku = ${finalSku}, category_id = ${categoryId},
          short_description = ${shortDescription}, description = ${description},
          price_type = ${priceType}, price = ${price}, previous_price = ${previousPrice},
          currency = ${currency}, availability = ${availability}, status = ${status},
          featured = ${Boolean(input.featured)}, show_on_homepage = ${Boolean(input.showOnHomepage)},
          specs = ${JSON.stringify(specs)}::jsonb, image = ${image}, gallery = ${JSON.stringify(gallery)}::jsonb,
          updated_at = ${now}
        WHERE id = ${id}`;
      refresh();
      return { ok: true, data: { id } };
    }

    const newId = `prd-${randomUUID().slice(0, 8)}`;
    await sql`
      INSERT INTO products (
        id, name, slug, sku, category_id, short_description, description, price_type, price, previous_price,
        currency, availability, status, featured, show_on_homepage, specs, image, gallery, created_at, updated_at
      ) VALUES (
        ${newId}, ${name}, ${slug}, ${finalSku}, ${categoryId}, ${shortDescription}, ${description},
        ${priceType}, ${price}, ${previousPrice}, ${currency}, ${availability}, ${status},
        ${Boolean(input.featured)}, ${Boolean(input.showOnHomepage)}, ${JSON.stringify(specs)}::jsonb,
        ${image}, ${JSON.stringify(gallery)}::jsonb, ${now}, ${now}
      )`;
    refresh();
    return { ok: true, data: { id: newId } };
  } catch (error) {
    return failure(error, "Could not save the product. Please try again.");
  }
}

export async function duplicateProduct(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const rows = (await sql`SELECT * FROM products WHERE id = ${id} LIMIT 1`) as Row[];
    const row = rows[0];
    if (!row) return { ok: false, error: "Product not found." };

    const newId = `prd-${randomUUID().slice(0, 8)}`;
    const name = `${String(row.name)} (Copy)`.slice(0, 180);
    const slug = await uniqueProductSlug(`${String(row.slug)}-copy`, newId);
    const sku = await uniqueSku(`${String(row.sku).slice(0, 44)}-COPY`, newId);
    const now = new Date().toISOString();

    await sql`
      INSERT INTO products (
        id, name, slug, sku, category_id, short_description, description, price_type, price, previous_price,
        currency, availability, status, featured, show_on_homepage, specs, image, gallery, created_at, updated_at
      ) VALUES (
        ${newId}, ${name}, ${slug}, ${sku}, ${String(row.category_id)}, ${String(row.short_description ?? "")},
        ${String(row.description ?? "")}, ${String(row.price_type ?? "request")}, ${cleanNumber(row.price)},
        ${cleanNumber(row.previous_price)}, ${String(row.currency ?? "NGN")}, ${String(row.availability ?? "in_stock")},
        'draft', FALSE, FALSE, ${JSON.stringify(row.specs ?? [])}::jsonb, ${String(row.image ?? "")},
        ${JSON.stringify(row.gallery ?? [])}::jsonb, ${now}, ${now}
      )`;
    refresh();
    return { ok: true, data: { id: newId } };
  } catch (error) {
    return failure(error, "Could not duplicate the product.");
  }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const rows = (await sql`SELECT id, name FROM products WHERE id = ${id} LIMIT 1`) as Row[];
    if (!rows[0]) return { ok: false, error: "Product not found." };

    await sql`DELETE FROM products WHERE id = ${id}`;

    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not delete the product.");
  }
}

export async function bulkSetProductStatus(ids: string[], status: ProductStatus): Promise<ActionResult<{ updated: number }>> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const cleanIds = Array.from(new Set(ids.filter((value) => typeof value === "string" && value.length > 0))).slice(0, 500);
    if (cleanIds.length === 0) return { ok: false, error: "Select at least one product." };
    const nextStatus: ProductStatus = status === "published" ? "published" : "draft";
    const now = new Date().toISOString();
    let updated = 0;

    if (nextStatus === "published") {
      const blocked: string[] = [];
      for (const id of cleanIds) {
        const rows = (await sql`SELECT name, price_type, price FROM products WHERE id = ${id}`) as Row[];
        const row = rows[0];
        if (!row) continue;
        if (row.price_type === "fixed" && (cleanNumber(row.price) === null || Number(row.price) <= 0)) {
          blocked.push(String(row.name));
          continue;
        }
        await sql`UPDATE products SET status = 'published', updated_at = ${now} WHERE id = ${id}`;
        updated += 1;
      }
      refresh();
      if (blocked.length > 0) {
        return {
          ok: updated > 0,
          data: { updated },
          error: `${blocked.length} fixed-price product${blocked.length === 1 ? " has" : "s have"} no price and could not be published: ${blocked.join(", ")}.`,
        };
      }
      return { ok: true, data: { updated } };
    }

    for (const id of cleanIds) {
      await sql`UPDATE products SET status = 'draft', updated_at = ${now} WHERE id = ${id}`;
      updated += 1;
    }
    refresh();
    return { ok: true, data: { updated } };
  } catch (error) {
    return failure(error, "Could not update the selected products.");
  }
}

