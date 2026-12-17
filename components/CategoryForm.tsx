"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { saveCategory } from "@/lib/actions/categories";
import { errorMessage, toast, uploadImage } from "@/lib/client";
import { slugify } from "@/lib/format";
import type { Category, CategoryInput } from "@/lib/types";

export function CategoryForm({ category, nextOrder }: { category: (Category & { productCount?: number }) | null; nextOrder: number }) {
  const router = useRouter();
  const isEdit = Boolean(category);
  const [draft, setDraft] = useState<CategoryInput>(() => ({
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    description: category?.description ?? "",
    image: category?.image ?? "",
    displayOrder: category?.displayOrder ?? nextOrder,
    status: category?.status ?? "active",
  }));
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploadingLabel, setUploadingLabel] = useState<string | null>(null);

  function update<K extends keyof CategoryInput>(key: K, value: CategoryInput[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function handleName(value: string) {
    setDraft((prev) => ({ ...prev, name: value, slug: slugTouched ? prev.slug : slugify(value) }));
  }

  async function handleImage(file: File | undefined) {
    if (!file) return;
    setUploadingLabel("Optimising image…");
    try {
      const item = await uploadImage(file, "category", {
        maxDimension: 1200,
        onProgress: (label) => setUploadingLabel(label),
      });
      update("image", item.url);
      toast("Category image uploaded.");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setUploadingLabel(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || uploadingLabel) return;
    if (!draft.name.trim()) {
      toast("Enter a category name.", "error");
      document.getElementById("category-name")?.focus();
      return;
    }
    const order = Number(draft.displayOrder);
    if (!Number.isFinite(order) || order < 0) {
      toast("Display order must be zero or a positive whole number.", "error");
      return;
    }
    setSaving(true);
    try {
      const result = await saveCategory(category?.id ?? null, {
        ...draft,
        name: draft.name.trim(),
        slug: draft.slug.trim() || slugify(draft.name),
        description: draft.description.trim(),
        displayOrder: Math.trunc(order),
      });
      if (!result.ok) {
        toast(result.error ?? "Could not save the category.", "error");
        setSaving(false);
        return;
      }
      toast(isEdit ? `“${draft.name.trim()}” was updated.` : `“${draft.name.trim()}” was created.`);
      router.push("/admin/categories");
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
      setSaving(false);
    }
  }

  return (
    <>
      {saving ? <div className="saving-bar" aria-hidden="true" /> : null}
      <PageHeader
        back={{ href: "/admin/categories", label: "Back to Categories" }}
        eyebrow="Catalogue"
        title={isEdit ? "Edit Category" : "Add Category"}
        subtitle={
          isEdit
            ? `Update “${category?.name}” and how it appears in the catalogue.`
            : "Create a new supply category. You can start adding products to it immediately after saving."
        }
        actions={
          <Link href="/admin/categories" className="btn btn-outline">
            <Icon name="close" />
            Cancel
          </Link>
        }
      />

      <form onSubmit={handleSubmit}>
        <input
          id="category-image-input"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void handleImage(file);
          }}
        />

        <div className="form-layout">
          <div className="form-main">
            <section className="card">
              <div className="card-head">
                <div className="section-heading">
                  <span className="section-number">01</span>
                  <div>
                    <h2 className="card-title">Category Details</h2>
                    <p className="card-sub">Name, web address and a short description for the public catalogue.</p>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <div className="form-grid">
                  <label className="field">
                    <span className="field-label">Category Name <span className="required">*</span></span>
                    <input
                      id="category-name"
                      className="input"
                      type="text"
                      value={draft.name}
                      onChange={(event) => handleName(event.target.value)}
                      placeholder="e.g. Marine & Mooring Ropes"
                      maxLength={140}
                      required
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Slug</span>
                    <input
                      className="input mono"
                      type="text"
                      value={draft.slug}
                      onChange={(event) => { setSlugTouched(true); update("slug", event.target.value); }}
                      placeholder="marine-mooring-ropes"
                      maxLength={120}
                    />
                    <span className="field-hint">Auto-generated from the name. A number is appended if the slug is already used.</span>
                  </label>
                  <label className="field field-full">
                    <span className="field-label">Description</span>
                    <textarea
                      className="textarea"
                      value={draft.description}
                      onChange={(event) => update("description", event.target.value)}
                      placeholder="Summarise the types of products customers will find in this category."
                      maxLength={1200}
                      style={{ minHeight: 110 }}
                    />
                    <span className="field-hint">{draft.description.length}/1200 characters. Shown on the category card on the homepage.</span>
                  </label>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <div className="section-heading">
                  <span className="section-number">02</span>
                  <div>
                    <h2 className="card-title">Category Image</h2>
                    <p className="card-sub">A clear landscape photo works best on category cards. Uploads are stored in your S3 bucket.</p>
                  </div>
                </div>
              </div>
              <div className="card-body">
                {draft.image ? (
                  <div className="upload-preview">
                    <div className="upload-image" style={{ width: 220, height: 150 }}>
                      <img src={draft.image} alt="Category preview" />
                    </div>
                    <div className="upload-image-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => document.getElementById("category-image-input")?.click()} disabled={uploadingLabel !== null}>
                        <Icon name="swap_horiz" />
                        Replace Image
                      </button>
                      <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => update("image", "")} disabled={uploadingLabel !== null}>
                        <Icon name="delete" />
                        Remove Image
                      </button>
                      <span className="field-hint">Landscape images around 1200 × 800 px display best. Automatically resized to 1200px.</span>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="upload-zone" style={{ width: "100%" }} onClick={() => document.getElementById("category-image-input")?.click()} disabled={uploadingLabel !== null}>
                    <Icon name={uploadingLabel ? "hourglass_top" : "add_photo_alternate"} />
                    <strong>{uploadingLabel ?? "Upload category image"}</strong>
                    <span>Click to choose an image. JPG, PNG, WebP, AVIF or GIF up to 25 MB.</span>
                  </button>
                )}
                {uploadingLabel ? (
                  <div className="inline-note mt-12" role="status">
                    <Icon name="cloud_upload" />
                    <span>{uploadingLabel} Please keep this page open.</span>
                  </div>
                ) : null}
              </div>
            </section>
          </div>

          <aside className="form-side">
            <section className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Display &amp; Status</h2>
                  <p className="card-sub">Ordering and visibility on the website.</p>
                </div>
              </div>
              <div className="card-body">
                <div className="field">
                  <label className="field-label" htmlFor="category-order">Display Order</label>
                  <input
                    id="category-order"
                    className="input mono"
                    type="number"
                    min={0}
                    max={9999}
                    step={1}
                    value={draft.displayOrder}
                    onChange={(event) => update("displayOrder", Number(event.target.value))}
                  />
                  <span className="field-hint">Lower numbers appear first. You can also reorder categories with the arrows on the Categories page.</span>
                </div>
                <div className="field mt-16">
                  <label className="field-label" htmlFor="category-status">Status</label>
                  <select
                    id="category-status"
                    className="select"
                    value={draft.status}
                    onChange={(event) => update("status", event.target.value === "inactive" ? "inactive" : "active")}
                  >
                    <option value="active">Active — shown on the website</option>
                    <option value="inactive">Inactive — hidden from the website</option>
                  </select>
                </div>

                <div className="divider mt-20 mb-16" />
                <span className="field-label">Category Preview</span>
                <div className="mt-8" style={{ border: "1px solid var(--line)", borderRadius: 8, overflow: "hidden", background: "#fff" }}>
                  <div style={{ aspectRatio: "16 / 9", background: "#e8eef5", overflow: "hidden" }}>
                    {draft.image ? (
                      <img src={draft.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    ) : (
                      <div className="flex items-center justify-center" style={{ width: "100%", height: "100%", color: "#94a3b8" }}>
                        <Icon name="image" style={{ fontSize: 30 }} />
                      </div>
                    )}
                  </div>
                  <div style={{ padding: 12 }}>
                    <div className="flex items-center gap-6 flex-wrap mb-8">
                      <span className={`badge ${draft.status === "active" ? "badge-green" : "badge-gray"}`}>{draft.status === "active" ? "Active" : "Inactive"}</span>
                      {category ? <span className="badge badge-outline">{category.productCount} product{category.productCount === 1 ? "" : "s"}</span> : null}
                    </div>
                    <div className="cell-title">{draft.name || "Category name"}</div>
                    <div className="cell-sub mono">/{draft.slug || "category-slug"}</div>
                    <p className="small subtle mt-8" style={{ lineHeight: 1.5 }}>
                      {draft.description ? (draft.description.length > 130 ? `${draft.description.slice(0, 129)}…` : draft.description) : "Category description will appear here."}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="card side-actions-card">
              <div className="card-body">
                <div className="side-actions">
                  <button type="submit" className="btn btn-primary" disabled={saving || uploadingLabel !== null}>
                    {saving ? <span className="spinner" /> : <Icon name="save" />}
                    {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Category"}
                  </button>
                  <Link href="/admin/categories" className={`btn btn-ghost ${saving ? "disabled" : ""}`} aria-disabled={saving} onClick={(event) => { if (saving) event.preventDefault(); }}>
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
