import type { Metadata } from "next";
import { CompanyForm } from "@/components/CompanyForm";
import { getCompanyData } from "@/lib/data";

export const metadata: Metadata = { title: "Company Information" };
export const dynamic = "force-dynamic";

export default async function CompanyPage() {
  const company = await getCompanyData();
  return <CompanyForm company={company} />;
}
