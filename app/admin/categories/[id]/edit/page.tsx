import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/CategoryForm";
import { getCategoriesWithCounts } from "@/lib/data";

export const metadata: Metadata = { title: "Edit Category" };
export const dynamic = "force-dynamic";

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const categories = await getCategoriesWithCounts();
  const category = categories.find((item) => item.id === id);
  if (!category) notFound();
  return <CategoryForm category={category} nextOrder={category.displayOrder} />;
}
