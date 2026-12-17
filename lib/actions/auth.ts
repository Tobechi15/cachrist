"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authenticateAdmin, createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";

export interface LoginState {
  error?: string;
}

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Enter your email address and password." };

  try {
    const admin = await authenticateAdmin(email, password);
    if (!admin) return { error: "The email or password is incorrect." };

    const store = await cookies();
    store.set(SESSION_COOKIE, createSessionToken(admin.id), sessionCookieOptions());
  } catch (error) {
    console.error("Login failed", error);
    const message = error instanceof Error ? error.message : "";
    if (message.includes("DATABASE_URL")) {
      return { error: "Database is not configured yet. Add DATABASE_URL to .env.local and restart the server." };
    }
    if (message.includes("AUTH_SECRET")) {
      return { error: "AUTH_SECRET is not configured. Add a long random value to .env.local and restart the server." };
    }
    if (message.includes("ADMIN_PASSWORD")) {
      return { error: "Admin account is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local, then try again." };
    }
    return { error: "Could not sign in right now. Check the database connection and try again." };
  }

  redirect("/admin/dashboard");
}

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
