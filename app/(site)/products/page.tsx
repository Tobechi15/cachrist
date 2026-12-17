import type { Metadata } from "next";
import { ProductsClient } from "@/components/site/ProductsClient";

export const metadata: Metadata = {
  title: "Our Products",
  description:
    "Browse the C.A CHRIST NIG. LIMITED catalogue of marine and mooring ropes, safety equipment, oilfield tools, welding equipment, and industrial materials.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  return <ProductsClient initialCategory={category} />;
}
