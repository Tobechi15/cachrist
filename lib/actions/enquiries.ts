"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { ENQUIRY_STATUSES, formatMoney, STATUS_LABELS } from "@/lib/format";
import type {
  ActionResult,
  Currency,
  EnquiryFollowUp,
  EnquiryInput,
  EnquiryNote,
  EnquiryProduct,
  EnquiryStatus,
  Quotation,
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

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function getEnquiryRow(id: string): Promise<Row | null> {
  const sql = getSql();
  const rows = (await sql`SELECT * FROM enquiries WHERE id = ${id} LIMIT 1`) as Row[];
  return rows[0] ?? null;
}

export async function createEnquiry(input: EnquiryInput): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();

    const customerName = String(input.customerName ?? "").trim().slice(0, 160);
    const phone = String(input.phone ?? "").trim().slice(0, 40);
    const email = String(input.email ?? "").trim().slice(0, 160);
    const requirements = String(input.requirements ?? "").trim().slice(0, 4000);
    const products: EnquiryProduct[] = (Array.isArray(input.products) ? input.products : [])
      .map((item) => ({
        productId: item.productId ? String(item.productId) : undefined,
        name: String(item.name ?? "").trim().slice(0, 180),
        quantity: Math.max(1, Math.trunc(Number(item.quantity) || 1)),
      }))
      .filter((item) => item.name.length > 0);

    if (!customerName) return { ok: false, error: "Customer name is required." };
    if (!phone) return { ok: false, error: "Phone number is required." };
    if (products.length === 0) return { ok: false, error: "Add at least one requested product." };
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address or leave it blank." };

    const year = new Date().getFullYear();
    const prefix = `ENQ-${year}-`;
    const refRows = (await sql`SELECT ref FROM enquiries WHERE ref LIKE ${`${prefix}%`}`) as Row[];
    const max = refRows.reduce((highest, row) => {
      const n = Number(String(row.ref).slice(prefix.length));
      return Number.isFinite(n) && n > highest ? n : highest;
    }, 0);
    const ref = `${prefix}${String(max + 1).padStart(3, "0")}`;
    const id = `enq-${randomUUID().slice(0, 8)}`;
    const parsedDate = input.date ? new Date(input.date) : null;
    const recordedAt = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : new Date().toISOString();
    const followUps: EnquiryFollowUp[] = [{ type: "created", text: "Enquiry recorded manually in the admin dashboard.", date: recordedAt }];

    await sql`
      INSERT INTO enquiries (
        id, ref, customer_name, phone, email, products, requirements, notes, follow_ups, quotation, status, created_at, updated_at
      ) VALUES (
        ${id}, ${ref}, ${customerName}, ${phone}, ${email}, ${JSON.stringify(products)}::jsonb, ${requirements},
        '[]'::jsonb, ${JSON.stringify(followUps)}::jsonb, NULL, 'New', ${recordedAt}, ${recordedAt}
      )`;
    refresh();
    return { ok: true, data: { id } };
  } catch (error) {
    return failure(error, "Could not record the enquiry. Please try again.");
  }
}

export async function updateEnquiryStatus(id: string, status: EnquiryStatus): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    if (!ENQUIRY_STATUSES.includes(status)) return { ok: false, error: "Invalid enquiry status." };
    const row = await getEnquiryRow(id);
    if (!row) return { ok: false, error: "Enquiry not found." };
    const previous = String(row.status) as EnquiryStatus;
    if (previous === status) return { ok: true };

    const now = new Date().toISOString();
    const followUps = asArray<EnquiryFollowUp>(row.follow_ups);
    const type: EnquiryFollowUp["type"] = status === "Completed" ? "completed" : status === "Cancelled" ? "cancelled" : "status";
    const text =
      status === "Completed"
        ? "Enquiry marked as completed."
        : status === "Cancelled"
          ? "Enquiry marked as cancelled."
          : `Status changed from ${STATUS_LABELS[previous] ?? previous} to ${STATUS_LABELS[status] ?? status}.`;
    followUps.push({ type, text, date: now });

    await sql`
      UPDATE enquiries SET status = ${status}, follow_ups = ${JSON.stringify(followUps)}::jsonb, updated_at = ${now}
      WHERE id = ${id}`;
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not update the enquiry status.");
  }
}

export async function addEnquiryNote(id: string, noteText: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const text = String(noteText ?? "").trim().slice(0, 2000);
    if (!text) return { ok: false, error: "Write a note before adding it." };
    const row = await getEnquiryRow(id);
    if (!row) return { ok: false, error: "Enquiry not found." };

    const now = new Date().toISOString();
    const notes = asArray<EnquiryNote>(row.notes);
    notes.push({ text, date: now });
    const followUps = asArray<EnquiryFollowUp>(row.follow_ups);
    followUps.push({ type: "note", text: `Internal note added: ${text.length > 140 ? `${text.slice(0, 139)}…` : text}`, date: now });

    await sql`
      UPDATE enquiries SET notes = ${JSON.stringify(notes)}::jsonb, follow_ups = ${JSON.stringify(followUps)}::jsonb, updated_at = ${now}
      WHERE id = ${id}`;
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not add the note.");
  }
}

export async function recordQuotation(
  id: string,
  input: { amount: number; currency: Currency; note: string },
): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const amount = Number(input.amount);
    const currency: Currency = input.currency === "USD" ? "USD" : "NGN";
    const note = String(input.note ?? "").trim().slice(0, 1000);
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Enter a quotation amount greater than zero." };
    const row = await getEnquiryRow(id);
    if (!row) return { ok: false, error: "Enquiry not found." };

    const now = new Date().toISOString();
    const quotation: Quotation = { amount, currency, note, date: now };
    const followUps = asArray<EnquiryFollowUp>(row.follow_ups);
    followUps.push({ type: "quotation", text: `Quotation recorded: ${formatMoney(amount, currency)}.${note ? ` ${note}` : ""}`, date: now });

    await sql`
      UPDATE enquiries SET quotation = ${JSON.stringify(quotation)}::jsonb, status = 'Quoted',
        follow_ups = ${JSON.stringify(followUps)}::jsonb, updated_at = ${now}
      WHERE id = ${id}`;
    refresh();
    return { ok: true };
  } catch (error) {
    return failure(error, "Could not record the quotation.");
  }
}
