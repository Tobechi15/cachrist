import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { getCategories, getProduct, getSettingsData } from "@/lib/data";

export const metadata: Metadata = { title: "Product Details" };
export const dynamic = "force-dynamic";

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories, settings] = await Promise.all([getProduct(id), getCategories(), getSettingsData()]);
  if (!product) notFound();
  const category = categories.find((item) => item.id === product.categoryId) ?? null;
  return <ProductDetailClient product={product} category={category} settings={settings} />;
}
