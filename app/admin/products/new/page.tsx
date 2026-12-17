import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { ProductForm } from "@/components/ProductForm";
import { getCategories } from "@/lib/data";

export const metadata: Metadata = { title: "Add New Product" };
export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const categories = await getCategories();

  if (categories.length === 0) {
    return (
      <>
        <PageHeader
          back={{ href: "/admin/products", label: "Back to Products" }}
          eyebrow="Catalogue"
          title="Add New Product"
          subtitle="Every product belongs to a category. Create a category first, then return here to add the product."
        />
        <div className="card">
          <EmptyState
            icon="create_new_folder"
            title="Create a category first"
            text="No categories exist yet. Add at least one category so the product can be grouped correctly in the catalogue."
            action={<Link href="/admin/categories/new" className="btn btn-primary btn-sm"><Icon name="add" />Create Category</Link>}
          />
        </div>
      </>
    );
  }

  return <ProductForm product={null} categories={categories} />;
}
