import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ensureDatabase, getSql } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import type { AdminUser } from "@/lib/types";

export const SESSION_COOKIE = "cachrist_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function sessionSecret(): string {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is not configured. Add a long random value to .env.local.");
  }
  return "cachrist-development-session-secret";
}

function sign(value: string): string {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

export function createSessionToken(adminId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: adminId, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function verifySessionToken(token: string): string | null {
  try {
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;
    const expected = sign(payload);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string; exp?: number };
    if (!decoded.sub || !decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded.sub;
  } catch {
    return null;
  }
}

interface AdminRow {
  id: string;
  name: string;
  email: string;
  avatar: string;
  created_at: string;
}

export function mapAdmin(row: AdminRow): AdminUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatar: row.avatar || "",
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function getSessionAdmin(): Promise<AdminUser | null> {
  let adminId: string | null = null;
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token) adminId = verifySessionToken(token);
  } catch {
    return null;
  }
  if (!adminId) return null;
  try {
    await ensureDatabase();
    const sql = getSql();
    const rows = (await sql`
      SELECT id, name, email, avatar, created_at FROM admin_users WHERE id = ${adminId} LIMIT 1
    `) as AdminRow[];
    return rows[0] ? mapAdmin(rows[0]) : null;
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/login");
  return admin;
}

export async function authenticateAdmin(email: string, password: string): Promise<AdminUser | null> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, email, avatar, password_hash, created_at FROM admin_users WHERE lower(email) = ${email.trim().toLowerCase()} LIMIT 1
  `) as (AdminRow & { password_hash: string })[];
  const row = rows[0];
  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;
  return mapAdmin(row);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
