import type { Metadata } from "next";
import { ProductsClient } from "@/components/ProductsClient";
import { getCategories, getProducts, getSettingsData } from "@/lib/data";

export const metadata: Metadata = { title: "Products" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const [products, categories, settings] = await Promise.all([getProducts(), getCategories(), getSettingsData()]);
  const pick = (key: string) => {
    const value = sp[key];
    return typeof value === "string" ? value : "";
  };

  return (
    <ProductsClient
      products={products}
      categories={categories}
      perPage={Math.max(4, settings.catalogue.perPage || 8)}
      initialSearch={pick("search")}
      initialCategory={pick("category")}
      initialStatus={pick("status")}
      initialPricing={pick("pricing")}
      initialSort={pick("sort") || settings.catalogue.sortOrder || "newest"}
    />
  );
}
