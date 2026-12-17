import type { Metadata } from "next";
import { SettingsForm } from "@/components/SettingsForm";
import { requireAdmin } from "@/lib/auth";
import { getSettingsData } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [admin, settings] = await Promise.all([requireAdmin(), getSettingsData()]);
  return <SettingsForm admin={admin} settings={settings} />;
}
