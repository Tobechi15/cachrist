import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { requireAdmin } from "@/lib/auth";
import { getShellData } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const shell = await getShellData(admin.id);
  if (!shell) redirect("/login");
  return (
    <AdminShell shell={shell}>
      {children}
    </AdminShell>
  );
}
