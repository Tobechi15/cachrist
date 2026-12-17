"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { AvailabilityBadge, PricingBadge, ProductStatusBadge } from "@/components/Badges";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { useConfirm } from "@/components/ConfirmProvider";
import { deleteProduct, duplicateProduct } from "@/lib/actions/products";
import { errorMessage, toast } from "@/lib/client";
import { formatDate, formatMoney, productPriceLabel } from "@/lib/format";
import { richTextForDisplay, richTextLength } from "@/lib/rich-text";
import type { Category, Product, SettingsData } from "@/lib/types";

export function ProductDetailClient({
  product,
  category,
  settings,
}: {
  product: Product;
  category: Category | null;
  settings: SettingsData;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState<"duplicate" | "delete" | null>(null);
  const images = Array.from(new Set([product.image, ...product.gallery].filter(Boolean)));
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[Math.min(activeIndex, Math.max(0, images.length - 1))];
  const isRequest = product.priceType === "request" || product.price === null;

  async function handleDuplicate() {
    setBusy("duplicate");
    try {
      const result = await duplicateProduct(product.id);
      if (!result.ok || !result.data) {
        toast(result.error ?? "Could not duplicate the product.", "error");
        return;
      }
      toast("Product duplicated as a draft. You can now edit the copy.");
      router.push(`/admin/products/${result.data.id}/edit`);
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    const ok = await confirm({
      title: "Delete this product?",
      message: `“${product.name}” (${product.sku}) will be permanently deleted from the catalogue. This action cannot be undone.`,
      confirmLabel: "Delete Product",
      danger: true,
      icon: "delete",
    });
    if (!ok) return;
    setBusy("delete");
    try {
      const result = await deleteProduct(product.id);
      if (!result.ok) {
        toast(result.error ?? "Could not delete the product.", "error");
        return;
      }
      toast(`“${product.name}” was deleted.`);
      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        back={{ href: "/admin/products", label: "Back to Products" }}
        eyebrow="Product Details"
        title={product.name}
        subtitle={`${product.sku}${category ? ` · ${category.name}` : ""}`}
        actions={
          <>
            <button type="button" className="btn btn-outline" onClick={handleDuplicate} disabled={busy !== null}>
              {busy === "duplicate" ? <span className="spinner" /> : <Icon name="content_copy" />}
              Duplicate
            </button>
            <Link href={`/admin/products/${product.id}/edit`} className="btn btn-primary">
              <Icon name="edit" />
              Edit Product
            </Link>
            <button type="button" className="btn btn-outline-danger" onClick={handleDelete} disabled={busy !== null} aria-label="Delete product">
              {busy === "delete" ? <span className="spinner" /> : <Icon name="delete" />}
              Delete
            </button>
          </>
        }
      />

      <section className="card mb-20">
        <div className="card-body">
          <div className="product-preview">
            <div>
              <div className="preview-main">
                {activeImage ? <img src={activeImage} alt={product.name} /> : <Icon name="inventory_2" style={{ fontSize: 42, color: "#94a3b8" }} />}
              </div>
              {images.length > 1 ? (
                <div className="preview-thumbs">
                  {images.map((url, index) => (
                    <button
                      key={url}
                      type="button"
                      className={`preview-thumb ${index === activeIndex ? "active" : ""}`}
                      onClick={() => setActiveIndex(index)}
                      aria-label={`Show image ${index + 1}`}
                    >
                      <img src={url} alt="" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-12">
              <div className="flex flex-wrap items-center gap-6">
                <ProductStatusBadge status={product.status} />
                <PricingBadge type={product.priceType} />
                <AvailabilityBadge availability={product.availability} />
                {product.featured ? <span className="badge badge-amber"><Icon name="star" /> Featured</span> : null}
              </div>

              <div>
                {category ? <div className="eyebrow" style={{ marginBottom: 4 }}>{category.name}</div> : null}
                <div className="flex items-end gap-8 flex-wrap">
                  <span className={`price-display ${isRequest ? "request" : ""}`}>{productPriceLabel(product)}</span>
                  {product.priceType === "fixed" && product.previousPrice && product.previousPrice > (product.price ?? 0) ? (
                    <span className="price-was">{formatMoney(product.previousPrice, product.currency)}</span>
                  ) : null}
                </div>
                {!isRequest ? (
                  <div className="small subtle mt-4">
                    Fixed price in {product.currency}. {product.previousPrice && product.previousPrice > (product.price ?? 0) ? "Previous price displayed struck through." : "No previous price set."}
                  </div>
                ) : (
                  <div className="small subtle mt-4">Customers request a quotation for this product via WhatsApp.</div>
                )}
              </div>

              <p className="muted" style={{ fontSize: 14, lineHeight: 1.65 }}>
                {product.shortDescription || "No short description has been added for this product yet."}
              </p>

              {!settings.catalogue.showPrices ? (
                <div className="notice notice-warn">
                  <Icon name="visibility_off" />
                  <span>Prices are currently hidden on the public website. You can change this under Settings → Catalogue Settings.</span>
                </div>
              ) : null}

              <div className="meta-list">
                <div className="meta-row"><span>Category</span><span>{category?.name ?? "Uncategorised"}</span></div>
                <div className="meta-row"><span>Product Reference / SKU</span><span className="mono">{product.sku}</span></div>
                <div className="meta-row"><span>Slug</span><span className="mono">{product.slug}</span></div>
                <div className="meta-row"><span>Availability</span><span><AvailabilityBadge availability={product.availability} /></span></div>
                <div className="meta-row"><span>Featured product</span><span>{product.featured ? "Yes" : "No"}</span></div>
                <div className="meta-row"><span>Display on homepage</span><span>{product.showOnHomepage ? "Yes" : "No"}</span></div>
                <div className="meta-row"><span>Date added</span><span>{formatDate(product.createdAt, true)}</span></div>
                <div className="meta-row"><span>Last updated</span><span>{formatDate(product.updatedAt, true)}</span></div>
              </div>

              <div className="flex gap-8 flex-wrap mt-4">
                <Link href={`/admin/products/${product.id}/edit`} className="btn btn-primary">
                  <Icon name="edit" />
                  Edit Product
                </Link>
                <Link href="/admin/products" className="btn btn-outline">
                  <Icon name="arrow_back" />
                  Back to Products
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Full Product Description</h2>
              <p className="card-sub">Shown on the public product details page.</p>
            </div>
            <Link href={`/admin/products/${product.id}/edit`} className="btn btn-ghost btn-sm">
              <Icon name="edit" />
              Edit
            </Link>
          </div>
          <div className="card-body">
            {richTextLength(product.description) > 0 ? (
              <div className="rich-content" dangerouslySetInnerHTML={{ __html: richTextForDisplay(product.description) }} />
            ) : (
              <EmptyState icon="description" title="No full description yet" text="Add a detailed description so customers understand the product before enquiring." />
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Specifications</h2>
              <p className="card-sub">Technical details for procurement and quotations.</p>
            </div>
            <Link href={`/admin/products/${product.id}/edit`} className="btn btn-ghost btn-sm">
              <Icon name="edit" />
              Edit
            </Link>
          </div>
          {product.specs.length === 0 ? (
            <EmptyState icon="tune" title="No specifications added" text="Add key-value specifications such as material, diameter, certification or application." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  {product.specs.map((spec, index) => (
                    <tr key={`${spec.key}-${index}`}>
                      <td style={{ width: "38%", fontWeight: 600, color: "var(--navy)" }}>{spec.key}</td>
                      <td className="muted">{spec.value || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
