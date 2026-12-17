"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { getSettingsData, mergeSettings } from "@/lib/data";
import { hashPassword, verifyPassword } from "@/lib/password";
import type {
  ActionResult,
  AdminUpdateInput,
  CatalogueSettings,
  GeneralSettings,
  SettingsData,
  WhatsAppSettings,
} from "@/lib/types";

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

async function writeSiteSettings(next: SettingsData) {
  const sql = getSql();
  await sql`
    INSERT INTO settings (key, value, updated_at) VALUES ('site', ${JSON.stringify(next)}::jsonb, NOW())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
}

export async function saveGeneralSettings(input: GeneralSettings): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const current = await getSettingsData();
    const next = mergeSettings({
      ...current,
      general: {
        companyName: String(input.companyName ?? "").trim().slice(0, 160),
        websiteName: String(input.websiteName ?? "").trim().slice(0, 200),
        logo: String(input.logo ?? "").trim().slice(0, 1000),
        favicon: String(input.favicon ?? "").trim().slice(0, 1000),
        currency: input.currency === "USD" ? "USD" : "NGN",
        timezone: String(input.timezone ?? "").trim().slice(0, 80) || "Africa/Lagos",
      },
    });
    if (!next.general.companyName) return { ok: false, error: "Company name is required." };
    if (!next.general.websiteName) return { ok: false, error: "Website name is required." };
    await writeSiteSettings(next);
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not save general settings.");
  }
}

export async function saveCatalogueSettings(input: CatalogueSettings): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const current = await getSettingsData();
    const perPage = Math.trunc(Number(input.perPage));
    const featuredLimit = Math.trunc(Number(input.featuredLimit));
    const sortOrder = ["newest", "name_asc", "price_asc", "price_desc", "updated"].includes(String(input.sortOrder))
      ? input.sortOrder
      : "newest";
    if (!Number.isFinite(perPage) || perPage < 4 || perPage > 100) return { ok: false, error: "Products per page must be between 4 and 100." };
    if (!Number.isFinite(featuredLimit) || featuredLimit < 1 || featuredLimit > 24) return { ok: false, error: "Featured products limit must be between 1 and 24." };
    const next = mergeSettings({
      ...current,
      catalogue: {
        perPage,
        showPrices: Boolean(input.showPrices),
        sortOrder,
        enableEnquiries: Boolean(input.enableEnquiries),
        featuredLimit,
      },
    });
    await writeSiteSettings(next);
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not save catalogue settings.");
  }
}

export async function saveWhatsAppSettings(input: WhatsAppSettings): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const current = await getSettingsData();
    const next = mergeSettings({
      ...current,
      whatsapp: {
        number: String(input.number ?? "").trim().slice(0, 40),
        productMessage: String(input.productMessage ?? "").trim().slice(0, 600),
        quotationMessage: String(input.quotationMessage ?? "").trim().slice(0, 600),
        orderMessage: String(input.orderMessage ?? "").trim().slice(0, 600),
      },
    });
    if (!next.whatsapp.number) return { ok: false, error: "WhatsApp phone number is required." };
    if (!next.whatsapp.productMessage || !next.whatsapp.quotationMessage || !next.whatsapp.orderMessage) {
      return { ok: false, error: "All three default WhatsApp messages are required." };
    }
    await writeSiteSettings(next);
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not save WhatsApp settings.");
  }
}

export async function updateAdminAccount(input: AdminUpdateInput): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const name = String(input.name ?? "").trim().slice(0, 120);
    const email = String(input.email ?? "").trim().toLowerCase().slice(0, 160);
    const avatar = String(input.avatar ?? "").trim().slice(0, 1000);
    if (!name) return { ok: false, error: "Admin name is required." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address." };

    const rows = (await sql`SELECT password_hash FROM admin_users WHERE id = ${admin.id} LIMIT 1`) as Row[];
    if (!rows[0]) return { ok: false, error: "Admin account not found." };

    const duplicate = (await sql`SELECT id FROM admin_users WHERE lower(email) = ${email} AND id <> ${admin.id} LIMIT 1`) as Row[];
    if (duplicate[0]) return { ok: false, error: "That email address is already used by another admin." };

    let passwordHash = String(rows[0].password_hash);
    const newPassword = String(input.newPassword ?? "");
    if (newPassword) {
      const currentPassword = String(input.currentPassword ?? "");
      if (!currentPassword) return { ok: false, error: "Enter your current password to set a new one." };
      if (!verifyPassword(currentPassword, passwordHash)) return { ok: false, error: "Current password is incorrect." };
      if (newPassword.length < 8) return { ok: false, error: "New password must be at least 8 characters long." };
      passwordHash = hashPassword(newPassword);
    }

    await sql`
      UPDATE admin_users SET name = ${name}, email = ${email}, avatar = ${avatar}, password_hash = ${passwordHash}
      WHERE id = ${admin.id}`;
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not update the admin account.");
  }
}
