"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { getSettingsData, mergeCompany } from "@/lib/data";
import type { ActionResult, CompanyData } from "@/lib/types";

function failure(error: unknown, fallback: string): ActionResult<never> {
  console.error(fallback, error);
  const message = error instanceof Error ? error.message : "";
  if (message.includes("not configured")) return { ok: false, error: message };
  return { ok: false, error: fallback };
}

export async function updateCompany(input: CompanyData): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const company = mergeCompany({
      name: String(input.name ?? "").trim().slice(0, 160),
      corporateOffice: String(input.corporateOffice ?? "").trim().slice(0, 500),
      branchOffice: String(input.branchOffice ?? "").trim().slice(0, 500),
      phones: (Array.isArray(input.phones) ? input.phones : []).map((phone) => String(phone).trim().slice(0, 40)).filter(Boolean),
      email: String(input.email ?? "").trim().slice(0, 160),
      whatsapp: String(input.whatsapp ?? "").trim().slice(0, 40),
    });

    if (!company.name) return { ok: false, error: "Company name is required." };
    if (company.phones.length === 0) return { ok: false, error: "Add at least one phone number." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company.email)) return { ok: false, error: "Enter a valid company email address." };

    await sql`
      INSERT INTO settings (key, value, updated_at) VALUES ('company', ${JSON.stringify(company)}::jsonb, NOW())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;

    const site = await getSettingsData();
    const nextSite = { ...site, general: { ...site.general, companyName: company.name } };
    await sql`
      INSERT INTO settings (key, value, updated_at) VALUES ('site', ${JSON.stringify(nextSite)}::jsonb, NOW())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;

    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not save company information.");
  }
}
