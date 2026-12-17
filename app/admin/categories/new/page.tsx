import type { Metadata } from "next";
import { CategoryForm } from "@/components/CategoryForm";
import { getCategories } from "@/lib/data";

export const metadata: Metadata = { title: "Add Category" };
export const dynamic = "force-dynamic";

export default async function NewCategoryPage() {
  const categories = await getCategories();
  const nextOrder = categories.reduce((max, category) => Math.max(max, category.displayOrder), 0) + 1;
  return <CategoryForm category={null} nextOrder={nextOrder} />;
}
