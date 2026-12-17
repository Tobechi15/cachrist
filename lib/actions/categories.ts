"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { slugify } from "@/lib/format";
import type { ActionResult, CategoryInput } from "@/lib/types";

type Row = Record<string, unknown>;

function failure(error: unknown, fallback: string): ActionResult<never> {
  console.error(fallback, error);
  const message = error instanceof Error ? error.message : "";
  if (message.includes("not configured")) return { ok: false, error: message };
  return { ok: false, error: fallback };
}

function refresh() {
  revalidatePath("/", "layout");
}

async function uniqueCategorySlug(base: string, excludeId: string): Promise<string> {
  const sql = getSql();
  const root = slugify(base) || `category-${Date.now()}`;
  let candidate = root;
  for (let i = 2; i < 200; i += 1) {
    const rows = (await sql`SELECT id FROM categories WHERE slug = ${candidate} AND id <> ${excludeId} LIMIT 1`) as Row[];
    if (!rows[0]) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${randomUUID().slice(0, 6)}`;
}

export async function saveCategory(id: string | null, input: CategoryInput): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();

    const name = String(input.name ?? "").trim().slice(0, 140);
    const description = String(input.description ?? "").trim().slice(0, 1200);
    const image = String(input.image ?? "").trim().slice(0, 1000);
    const status = input.status === "inactive" ? "inactive" : "active";
    const displayOrder = Number.isFinite(Number(input.displayOrder)) ? Math.max(0, Math.trunc(Number(input.displayOrder))) : 0;

    if (!name) return { ok: false, error: "Category name is required." };

    const existingId = id ?? "";
    const slug = await uniqueCategorySlug(String(input.slug ?? "").trim() || name, existingId);

    if (id) {
      const existing = (await sql`SELECT id FROM categories WHERE id = ${id} LIMIT 1`) as Row[];
      if (!existing[0]) return { ok: false, error: "Category not found." };
      await sql`
        UPDATE categories SET name = ${name}, slug = ${slug}, description = ${description},
          image = ${image}, display_order = ${displayOrder}, status = ${status}
        WHERE id = ${id}`;
      refresh();
      return { ok: true, data: { id } };
    }

    const newId = `cat-${randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    await sql`
      INSERT INTO categories (id, name, slug, description, image, display_order, status, created_at)
      VALUES (${newId}, ${name}, ${slug}, ${description}, ${image}, ${displayOrder}, ${status}, ${now})`;
    refresh();
    return { ok: true, data: { id: newId } };
  } catch (error) {
    return failure(error, "Could not save the category. Please try again.");
  }
}

export async function moveCategory(id: string, direction: "up" | "down"): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const rows = (await sql`SELECT id, display_order FROM categories ORDER BY display_order ASC, name ASC`) as Row[];
    const index = rows.findIndex((row) => String(row.id) === id);
    if (index < 0) return { ok: false, error: "Category not found." };
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= rows.length) return { ok: true };

    const ordered = rows.map((row) => String(row.id));
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    for (let i = 0; i < ordered.length; i += 1) {
      await sql`UPDATE categories SET display_order = ${i + 1} WHERE id = ${ordered[i]}`;
    }
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not reorder the categories.");
  }
}

export async function toggleCategoryStatus(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const rows = (await sql`SELECT status FROM categories WHERE id = ${id} LIMIT 1`) as Row[];
    if (!rows[0]) return { ok: false, error: "Category not found." };
    const next = rows[0].status === "active" ? "inactive" : "active";
    await sql`UPDATE categories SET status = ${next} WHERE id = ${id}`;
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not update the category status.");
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const rows = (await sql`SELECT id, name FROM categories WHERE id = ${id} LIMIT 1`) as Row[];
    if (!rows[0]) return { ok: false, error: "Category not found." };
    const countRows = (await sql`SELECT COUNT(*)::int AS count FROM products WHERE category_id = ${id}`) as Row[];
    const count = Number(countRows[0]?.count ?? 0);
    if (count > 0) {
      return {
        ok: false,
        error: `“${String(rows[0].name)}” still has ${count} product${count === 1 ? "" : "s"}. Move or delete those products before deleting the category.`,
      };
    }
    await sql`DELETE FROM categories WHERE id = ${id}`;
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not delete the category.");
  }
}
