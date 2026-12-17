import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductDetailActions } from "@/components/site/ProductDetailActions";
import {
  categoryFor,
  formatPrice,
  siteProducts,
} from "@/lib/site-data";

export function generateStaticParams() {
  return siteProducts.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = siteProducts.find((p) => p.slug === slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.name,
    description: product.shortDescription,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = siteProducts.find((p) => p.slug === slug);
  if (!product) notFound();

  const category = categoryFor(product);
  const related = siteProducts
    .filter(
      (p) =>
        p.id !== product.id &&
        (p.categoryId === product.categoryId || p.featured),
    )
    .slice(0, 3);

  const gallery = [product.image, ...product.gallery].slice(0, 3);

  return (
    <div className="bg-surface-subtle py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 font-label text-label-sm text-on-surface-muted"
        >
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-primary">
            Products
          </Link>
          <span>/</span>
          <span className="text-secondary">{category?.name ?? "Industrial Supplies"}</span>
          <span>/</span>
          <span className="text-primary">{product.name}</span>
        </nav>

        <section className="bg-surface border border-outline rounded-md p-5 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 flex flex-col gap-3">
              <div className="aspect-[4/3] bg-surface-subtle border border-outline rounded-md overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              {gallery.length > 1 && (
                <div className="grid grid-cols-3 gap-3">
                  {gallery.map((image, idx) => (
                    <div
                      key={`${image}-${idx}`}
                      className={
                        idx === 0
                          ? "aspect-[4/3] rounded-sm overflow-hidden border-2 border-primary"
                          : "aspect-[4/3] rounded-sm overflow-hidden border border-outline"
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image}
                        alt={`${product.name} view ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-sm bg-secondary-container text-on-secondary-container font-label text-label-sm uppercase tracking-wider">
                  {category?.name ?? "Industrial Supplies"}
                </span>
                <span className="font-mono text-mono-md text-on-surface-muted">
                  REF: {product.sku}
                </span>
              </div>

              <h1 className="font-headline text-display-lg-mobile sm:text-headline-lg text-primary">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={
                    product.priceType === "request"
                      ? "px-3 py-1.5 rounded-sm bg-accent-container text-on-accent-container font-label text-label-lg"
                      : "px-3 py-1.5 rounded-sm bg-primary-container text-primary font-label text-label-lg tabular-nums"
                  }
                >
                  {formatPrice(product)}
                </span>
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-success">
                  <span
                    className="material-symbols-outlined text-title-md"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span>
                    {product.availability === "in_stock"
                      ? "Available for Supply & Bulk Orders"
                      : product.availability === "low_stock"
                        ? "Limited Stock — Confirm Availability"
                        : "Available Made to Order"}
                  </span>
                </span>
              </div>

              <p className="font-body text-body-lg text-on-surface-muted text-pretty">
                {product.description || product.shortDescription}
              </p>

              <ProductDetailActions product={product} />
            </div>
          </div>
        </section>

        {product.specs.length > 0 && (
          <section className="bg-surface border border-outline rounded-md p-5 sm:p-8 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md text-primary">
                Technical Specifications
              </h2>
              <span className="font-body text-body-md text-on-surface-muted">
                Confirm exact dimensions &amp; test certificates upon quotation.
              </span>
            </div>
            <div className="border border-outline rounded-md overflow-hidden bg-surface overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-subtle border-b border-outline">
                  <tr>
                    <th
                      scope="col"
                      className="px-4 py-3 font-label text-label-sm text-primary uppercase tracking-wider"
                    >
                      Parameter
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 font-label text-label-sm text-primary uppercase tracking-wider"
                    >
                      Specification
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {product.specs.map((spec, idx) => (
                    <tr
                      key={`${spec.key}-${idx}`}
                      className={idx % 2 === 1 ? "bg-surface-subtle border-t border-outline" : "border-t border-outline"}
                    >
                      <td className="px-4 py-3 font-label text-label-lg text-on-surface-muted">
                        {spec.key}
                      </td>
                      <td className="px-4 py-3 font-mono text-mono-md text-on-surface">
                        {spec.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-md text-primary">
                Related Marine &amp; Industrial Products
              </h2>
              <Link
                href="/products"
                className="font-label text-label-lg text-secondary hover:text-primary shrink-0"
              >
                View All Products →
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
