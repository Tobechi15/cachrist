import type { Metadata } from "next";
import { EnquiriesClient } from "@/components/EnquiriesClient";
import { getEnquiries, getProducts } from "@/lib/data";

export const metadata: Metadata = { title: "Quotations & Enquiries" };
export const dynamic = "force-dynamic";

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [enquiries, products] = await Promise.all([getEnquiries(), getProducts()]);
  const initialStatus = typeof sp.status === "string" ? sp.status : "";
  return (
    <EnquiriesClient
      enquiries={enquiries}
      initialStatus={initialStatus}
      productOptions={products.map((product) => ({ id: product.id, name: product.name }))}
    />
  );
}
