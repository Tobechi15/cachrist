import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getSessionAdmin } from "@/lib/auth";
import { DEFAULT_ADMIN } from "@/lib/seed";

export const metadata: Metadata = { title: "Admin Sign In" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const admin = await getSessionAdmin();
  if (admin) redirect("/admin/dashboard");
  const showHint = process.env.NODE_ENV !== "production";
  return (
    <LoginForm
      showHint={showHint}
      defaultEmail={showHint ? (process.env.ADMIN_EMAIL || DEFAULT_ADMIN.email) : ""}
      defaultPassword={showHint && !process.env.ADMIN_PASSWORD ? DEFAULT_ADMIN.password : ""}
    />
  );
}
