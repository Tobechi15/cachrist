import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/ProductForm";
import { getCategories, getProduct } from "@/lib/data";

export const metadata: Metadata = { title: "Edit Product" };
export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([getProduct(id), getCategories()]);
  if (!product) notFound();
  return <ProductForm product={product} categories={categories} />;
}
