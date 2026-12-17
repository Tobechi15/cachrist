import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnquiryDetailClient } from "@/components/EnquiryDetailClient";
import { getEnquiry } from "@/lib/data";

export const metadata: Metadata = { title: "Enquiry Details" };
export const dynamic = "force-dynamic";

export default async function EnquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const enquiry = await getEnquiry(id);
  if (!enquiry) notFound();
  return <EnquiryDetailClient enquiry={enquiry} />;
}
