import type { Metadata } from "next";
import { CategoriesClient } from "@/components/CategoriesClient";
import { getCategoriesWithCounts } from "@/lib/data";

export const metadata: Metadata = { title: "Categories" };
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const categories = await getCategoriesWithCounts();
  return <CategoriesClient categories={categories} />;
}
