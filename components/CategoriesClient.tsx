"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { useConfirm } from "@/components/ConfirmProvider";
import { deleteCategory, moveCategory, toggleCategoryStatus } from "@/lib/actions/categories";
import { errorMessage, toast } from "@/lib/client";
import { truncate } from "@/lib/format";
import type { CategoryWithCount } from "@/lib/types";

export function CategoriesClient({ categories }: { categories: CategoryWithCount[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (category) =>
        category.name.toLowerCase().includes(q) ||
        category.slug.toLowerCase().includes(q) ||
        category.description.toLowerCase().includes(q),
    );
  }, [categories, search]);

  const totalProducts = categories.reduce((sum, category) => sum + category.productCount, 0);
  const activeCount = categories.filter((category) => category.status === "active").length;

  function refresh() {
    startRefresh(() => router.refresh());
  }

  async function handleMove(category: CategoryWithCount, direction: "up" | "down") {
    setBusy(`move-${category.id}`);
    try {
      const result = await moveCategory(category.id, direction);
      if (!result.ok) toast(result.error ?? "Could not reorder categories.", "error");
      else refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleToggle(category: CategoryWithCount) {
    setBusy(`toggle-${category.id}`);
    try {
      const result = await toggleCategoryStatus(category.id);
      if (!result.ok) toast(result.error ?? "Could not update category status.", "error");
      else {
        toast(`“${category.name}” was ${category.status === "active" ? "deactivated" : "activated"}.`);
        refresh();
      }
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(category: CategoryWithCount) {
    if (category.productCount > 0) {
      toast(
        `“${category.name}” still has ${category.productCount} product${category.productCount === 1 ? "" : "s"}. Move or delete those products before deleting the category.`,
        "error",
      );
      return;
    }
    const ok = await confirm({
      title: "Delete this category?",
      message: `“${category.name}” will be permanently deleted. This action cannot be undone.`,
      confirmLabel: "Delete Category",
      danger: true,
      icon: "delete",
    });
    if (!ok) return;
    setBusy(`delete-${category.id}`);
    try {
      const result = await deleteCategory(category.id);
      if (!result.ok) {
        toast(result.error ?? "Could not delete the category.", "error");
        return;
      }
      toast(`“${category.name}” was deleted.`);
      refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Category Management"
        subtitle="Organise products into clear supply categories. The display order controls how categories appear on the public website."
        actions={
          <Link href="/admin/categories/new" className="btn btn-primary">
            <Icon name="add" />
            Add Category
          </Link>
        }
      />

      <div className="grid-3 mb-20">
        <div className="card" style={{ padding: "14px 16px" }}>
          <div className="flex items-center gap-12">
            <span className="kpi-icon navy"><Icon name="category" /></span>
            <div>
              <div className="kpi-label">Total Categories</div>
              <div className="kpi-value" style={{ fontSize: 22 }}>{categories.length}</div>
            </div>
          </div>
        </div>
        <div className="card" style={{ padding: "14px 16px" }}>
          <div className="flex items-center gap-12">
            <span className="kpi-icon green"><Icon name="check_circle" /></span>
            <div>
              <div className="kpi-label">Active Categories</div>
              <div className="kpi-value" style={{ fontSize: 22 }}>{activeCount}</div>
            </div>
          </div>
        </div>
        <div className="card" style={{ padding: "14px 16px" }}>
          <div className="flex items-center gap-12">
            <span className="kpi-icon blue"><Icon name="inventory_2" /></span>
            <div>
              <div className="kpi-label">Products Categorised</div>
              <div className="kpi-value" style={{ fontSize: 22 }}>{totalProducts}</div>
            </div>
          </div>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Product Categories</h2>
            <p className="card-sub">
              {filtered.length} of {categories.length} categor{categories.length === 1 ? "y" : "ies"}
              {search.trim() ? " match your search" : " · use the arrows to change display order"}
              {isRefreshing ? " · refreshing…" : ""}
            </p>
          </div>
          <div className="search-box" style={{ flex: "0 1 280px" }}>
            <Icon name="search" />
            <input
              className="input input-sm"
              type="search"
              placeholder="Search categories…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search categories"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={categories.length === 0 ? "category" : "search_off"}
            title={categories.length === 0 ? "No categories yet" : "No categories match your search"}
            text={
              categories.length === 0
                ? "Start with a category such as Marine & Mooring Ropes, then add products to it."
                : "Try a different category name or clear the search."
            }
            action={
              categories.length === 0 ? (
                <Link href="/admin/categories/new" className="btn btn-primary btn-sm"><Icon name="add" />Add Category</Link>
              ) : (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setSearch("")}>Clear search</button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table table-wide" style={{ minWidth: 1020 }}>
              <thead>
                <tr>
                  <th style={{ width: 86 }}>Order</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((category, index) => {
                  const isFirst = categories[0]?.id === category.id;
                  const isLast = categories[categories.length - 1]?.id === category.id;
                  const reorderDisabled = Boolean(search.trim()) || busy !== null;
                  return (
                    <tr key={category.id}>
                      <td>
                        <div className="flex items-center gap-8">
                          <div className="order-btns">
                            <button
                              type="button"
                              className="order-btn"
                              onClick={() => handleMove(category, "up")}
                              disabled={reorderDisabled || isFirst || index === 0}
                              aria-label={`Move ${category.name} up`}
                              title={search.trim() ? "Clear search to reorder" : "Move up"}
                            >
                              <Icon name="keyboard_arrow_up" />
                            </button>
                            <button
                              type="button"
                              className="order-btn"
                              onClick={() => handleMove(category, "down")}
                              disabled={reorderDisabled || isLast || index === filtered.length - 1}
                              aria-label={`Move ${category.name} down`}
                              title={search.trim() ? "Clear search to reorder" : "Move down"}
                            >
                              <Icon name="keyboard_arrow_down" />
                            </button>
                          </div>
                          <span className="mono subtle">{String(category.displayOrder).padStart(2, "0")}</span>
                        </div>
                      </td>
                      <td>
                        <div className="cell-main">
                          <span className="thumb thumb-lg">
                            {category.image ? <img src={category.image} alt="" /> : <Icon name="category" />}
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <Link href={`/admin/categories/${category.id}/edit`} className="cell-title">{category.name}</Link>
                            <span className="cell-sub mono">/{category.slug}</span>
                          </span>
                        </div>
                      </td>
                      <td className="subtle" style={{ maxWidth: 300 }}>
                        {category.description ? truncate(category.description, 90) : <span>—</span>}
                      </td>
                      <td>
                        <Link href={`/admin/products?category=${category.id}`} className="link">
                          {category.productCount} product{category.productCount === 1 ? "" : "s"}
                        </Link>
                        <span className="cell-sub">{category.activeProductCount} published</span>
                      </td>
                      <td>
                        <span className={`badge ${category.status === "active" ? "badge-green" : "badge-gray"}`}>
                          {category.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="actions">
                          <Link href={`/admin/categories/${category.id}/edit`} className="btn btn-outline btn-sm">
                            <Icon name="edit" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => handleToggle(category)}
                            disabled={busy !== null}
                            aria-label={category.status === "active" ? `Deactivate ${category.name}` : `Activate ${category.name}`}
                            title={category.status === "active" ? "Deactivate category" : "Activate category"}
                            style={{ color: category.status === "active" ? "var(--amber)" : "var(--green)" }}
                          >
                            {busy === `toggle-${category.id}` ? <span className="spinner" /> : <Icon name={category.status === "active" ? "toggle_on" : "toggle_off"} />}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => handleDelete(category)}
                            disabled={busy !== null}
                            aria-label={`Delete ${category.name}`}
                            title={category.productCount > 0 ? "Move or delete its products first" : "Delete category"}
                            style={{ color: category.productCount > 0 ? "#94a3b8" : "var(--red)" }}
                          >
                            {busy === `delete-${category.id}` ? <span className="spinner" /> : <Icon name="delete" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="card-foot">
          <span className="small subtle">Categories with products cannot be deleted until those products are moved or removed.</span>
          <Link href="/admin/products" className="link small">View all products</Link>
        </div>
      </section>
    </>
  );
}
