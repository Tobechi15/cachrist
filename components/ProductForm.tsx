"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { saveProduct } from "@/lib/actions/products";
import { errorMessage, toast, uploadImage } from "@/lib/client";
import { CURRENCY_SYMBOL, slugify } from "@/lib/format";
import type { Availability, Category, Currency, PriceType, Product, ProductInput } from "@/lib/types";

function initialDraft(product: Product | null, categories: Category[]): ProductInput {
  if (product) {
    return {
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      categoryId: product.categoryId,
      shortDescription: product.shortDescription,
      description: product.description,
      priceType: product.priceType,
      price: product.price,
      previousPrice: product.previousPrice,
      currency: product.currency,
      availability: product.availability,
      status: product.status,
      featured: product.featured,
      showOnHomepage: product.showOnHomepage,
      specs: product.specs.map((spec) => ({ ...spec })),
      image: product.image,
      gallery: [...product.gallery],
    };
  }
  return {
    name: "",
    slug: "",
    sku: "",
    categoryId: categories.find((category) => category.status === "active")?.id ?? categories[0]?.id ?? "",
    shortDescription: "",
    description: "",
    priceType: "request",
    price: null,
    previousPrice: null,
    currency: "NGN",
    availability: "in_stock",
    status: "draft",
    featured: false,
    showOnHomepage: false,
    specs: [],
    image: "",
    gallery: [],
  };
}

export function ProductForm({ product, categories }: { product: Product | null; categories: Category[] }) {
  const router = useRouter();
  const isEdit = Boolean(product);
  const [draft, setDraft] = useState<ProductInput>(() => initialDraft(product, categories));
  const [saving, setSaving] = useState<"draft" | "published" | null>(null);
  const [uploadingLabel, setUploadingLabel] = useState<string | null>(null);

  function update<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function handleName(value: string) {
    setDraft((prev) => ({ ...prev, name: value, slug: isEdit ? prev.slug : slugify(value) }));
  }

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;
    setUploadingLabel("Uploading image…");
    try {
      const item = await uploadImage(file, "product", {
        maxDimension: 1400,
        onProgress: (label) => setUploadingLabel(label),
      });
      update("image", item.url);
      toast("Product image uploaded.");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setUploadingLabel(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploadingLabel) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent: "draft" | "published" = submitter?.value === "published" ? "published" : "draft";

    if (!draft.name.trim()) {
      toast("Enter a product name before saving.", "error");
      document.getElementById("product-name")?.focus();
      return;
    }
    if (!draft.sku.trim()) {
      toast("Enter a product reference / SKU before saving.", "error");
      document.getElementById("product-sku")?.focus();
      return;
    }
    if (!draft.categoryId) {
      toast("Choose a category for this product.", "error");
      document.getElementById("product-category")?.focus();
      return;
    }
    if (draft.priceType === "fixed" && intent === "published" && (draft.price === null || draft.price <= 0)) {
      toast("Enter a price greater than zero, or choose Request Price before publishing.", "error");
      document.getElementById("product-price")?.focus();
      return;
    }
    if (draft.priceType === "fixed" && (draft.price ?? 0) < 0) {
      toast("Price cannot be negative.", "error");
      return;
    }

    setSaving(intent);
    try {
      const payload: ProductInput = {
        ...draft,
        name: draft.name.trim(),
        sku: draft.sku.trim(),
        slug: draft.slug.trim() || slugify(draft.name),
        shortDescription: draft.shortDescription.trim(),
        description: draft.description.trim(),
        price: draft.priceType === "fixed" ? draft.price : null,
        previousPrice: draft.priceType === "fixed" ? draft.previousPrice : null,
      };
      const result = await saveProduct(product?.id ?? null, payload, intent);
      if (!result.ok || !result.data) {
        toast(result.error ?? "Could not save the product.", "error");
        setSaving(null);
        return;
      }
      toast(
        intent === "published"
          ? `“${payload.name}” was published to the catalogue.`
          : `“${payload.name}” was saved as a draft.`,
      );
      router.push(`/admin/products/${result.data.id}`);
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
      setSaving(null);
    }
  }

  const symbol = CURRENCY_SYMBOL[draft.currency];
  const isBusy = saving !== null || uploadingLabel !== null;

  return (
    <>
      {saving ? <div className="saving-bar" aria-hidden="true" /> : null}
      <PageHeader
        back={{ href: "/admin/products", label: "Back to Products" }}
        eyebrow="Catalogue"
        title={isEdit ? "Edit Product" : "Add New Product"}
        subtitle={isEdit ? `Update “${product?.name}”.` : "Fill in the essentials and publish, or save as a draft."}
      />

      <form id="product-form" onSubmit={handleSubmit} noValidate>
        <input
          id="main-image-input"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void handleImageUpload(file);
          }}
        />

        <div className="form-layout">
          <div className="form-main">
            <section className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Product Details</h2>
                  <p className="card-sub">Basic information shown in the catalogue.</p>
                </div>
              </div>
              <div className="card-body">
                <div className="form-grid">
                  <label className="field">
                    <span className="field-label">Product Name <span className="required">*</span></span>
                    <input
                      id="product-name"
                      className="input"
                      type="text"
                      value={draft.name}
                      onChange={(event) => handleName(event.target.value)}
                      placeholder="e.g. 8-Strand Polypropylene Ropes"
                      maxLength={180}
                      required
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Category <span className="required">*</span></span>
                    <select
                      id="product-category"
                      className="select"
                      value={draft.categoryId}
                      onChange={(event) => update("categoryId", event.target.value)}
                      required
                    >
                      {categories.length === 0 ? <option value="">No categories available</option> : null}
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}{category.status === "inactive" ? " (Inactive)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">Reference / SKU <span className="required">*</span></span>
                    <input
                      id="product-sku"
                      className="input mono"
                      type="text"
                      value={draft.sku}
                      onChange={(event) => update("sku", event.target.value.toUpperCase())}
                      placeholder="e.g. CAC-MR-021"
                      maxLength={60}
                      required
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Availability</span>
                    <select
                      id="product-availability"
                      className="select"
                      value={draft.availability}
                      onChange={(event) => update("availability", event.target.value as Availability)}
                    >
                      <option value="in_stock">In Stock</option>
                      <option value="low_stock">Low Stock</option>
                      <option value="out_of_stock">Out of Stock</option>
                      <option value="made_to_order">Made to Order</option>
                    </select>
                  </label>
                  <label className="field field-full">
                    <span className="field-label">Short Description</span>
                    <textarea
                      className="textarea"
                      value={draft.shortDescription}
                      onChange={(event) => update("shortDescription", event.target.value)}
                      placeholder="One or two sentences for product cards."
                      maxLength={400}
                      style={{ minHeight: 72 }}
                    />
                  </label>
                  <label className="field field-full">
                    <span className="field-label">Description</span>
                    <textarea
                      className="textarea"
                      value={draft.description}
                      onChange={(event) => update("description", event.target.value)}
                      placeholder="Describe the product, typical use and available sizes."
                      maxLength={14000}
                      style={{ minHeight: 140 }}
                    />
                  </label>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Price</h2>
                  <p className="card-sub">Set a fixed price or quote on request.</p>
                </div>
              </div>
              <div className="card-body">
                <div className="segmented" role="radiogroup" aria-label="Pricing type">
                  <label>
                    <input type="radio" name="priceType" value="fixed" checked={draft.priceType === "fixed"} onChange={() => update("priceType", "fixed" as PriceType)} />
                    <span><Icon name="sell" /> Fixed Price</span>
                  </label>
                  <label>
                    <input type="radio" name="priceType" value="request" checked={draft.priceType === "request"} onChange={() => update("priceType", "request" as PriceType)} />
                    <span><Icon name="request_quote" /> Request Price</span>
                  </label>
                </div>

                {draft.priceType === "fixed" ? (
                  <div className="form-grid mt-16">
                    <label className="field">
                      <span className="field-label">Price <span className="required">*</span></span>
                      <span className="input-group">
                        <span className="input-prefix">{symbol}</span>
                        <input
                          id="product-price"
                          className="input mono"
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          value={draft.price ?? ""}
                          onChange={(event) => update("price", event.target.value === "" ? null : Number(event.target.value))}
                          placeholder="0.00"
                        />
                      </span>
                    </label>
                    <label className="field">
                      <span className="field-label">Currency</span>
                      <select className="select" value={draft.currency} onChange={(event) => update("currency", event.target.value as Currency)}>
                        <option value="NGN">NGN — Naira (₦)</option>
                        <option value="USD">USD — US Dollar ($)</option>
                      </select>
                    </label>
                  </div>
                ) : (
                  <p className="inline-note mt-16">
                    <Icon name="info" />
                    <span>Customers will see “Request Price” and enquire on WhatsApp.</span>
                  </p>
                )}
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Image</h2>
                  <p className="card-sub">One clear photo of the product.</p>
                </div>
              </div>
              <div className="card-body">
                {draft.image ? (
                  <div className="upload-preview">
                    <div className="upload-image">
                      <img src={draft.image} alt="Product preview" />
                    </div>
                    <div className="upload-image-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => document.getElementById("main-image-input")?.click()} disabled={isBusy}>
                        <Icon name="swap_horiz" />
                        Replace Image
                      </button>
                      <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => update("image", "")} disabled={isBusy}>
                        <Icon name="delete" />
                        Remove Image
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="upload-zone" style={{ width: "100%" }} onClick={() => document.getElementById("main-image-input")?.click()} disabled={isBusy}>
                    <Icon name={uploadingLabel ? "hourglass_top" : "add_photo_alternate"} />
                    <strong>{uploadingLabel ?? "Upload product image"}</strong>
                    <span>JPG, PNG, WebP, AVIF or GIF up to 25 MB.</span>
                  </button>
                )}
              </div>
            </section>
          </div>

          <aside className="form-side">
            <section className="card side-actions-card">
              <div className="card-body">
                <div className="side-actions">
                  <button type="submit" name="intent" value="published" className="btn btn-primary" disabled={isBusy}>
                    {saving === "published" ? <span className="spinner" /> : <Icon name="publish" />}
                    {saving === "published" ? "Publishing…" : "Publish Product"}
                  </button>
                  <button type="submit" name="intent" value="draft" className="btn btn-outline" disabled={isBusy}>
                    {saving === "draft" ? <span className="spinner" /> : <Icon name="save" />}
                    {saving === "draft" ? "Saving draft…" : "Save as Draft"}
                  </button>
                  <Link href="/admin/products" className={`btn btn-ghost ${isBusy ? "disabled" : ""}`} aria-disabled={isBusy} onClick={(event) => { if (isBusy) event.preventDefault(); }}>
                    Cancel
                  </Link>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </form>
    </>
  );
}
