"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { PricingBadge, ProductStatusBadge } from "@/components/Badges";
import { useConfirm } from "@/components/ConfirmProvider";
import { bulkSetProductStatus, deleteProduct, duplicateProduct } from "@/lib/actions/products";
import { errorMessage, toast } from "@/lib/client";
import { formatDate, formatMoney, truncate } from "@/lib/format";
import type { Category, Product, ProductStatus } from "@/lib/types";

interface ProductsClientProps {
  products: Product[];
  categories: Category[];
  perPage: number;
  initialSearch: string;
  initialCategory: string;
  initialStatus: string;
  initialPricing: string;
  initialSort: string;
}

function sortProducts(products: Product[], sort: string): Product[] {
  const list = [...products];
  switch (sort) {
    case "name_asc":
      return list.sort((a, b) => a.name.localeCompare(b.name));
    case "price_asc":
      return list.sort((a, b) => (a.price ?? Number.POSITIVE_INFINITY) - (b.price ?? Number.POSITIVE_INFINITY));
    case "price_desc":
      return list.sort((a, b) => (b.price ?? Number.NEGATIVE_INFINITY) - (a.price ?? Number.NEGATIVE_INFINITY));
    case "updated":
      return list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    case "oldest":
      return list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    default:
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}

export function ProductsClient({
  products,
  categories,
  perPage,
  initialSearch,
  initialCategory,
  initialStatus,
  initialPricing,
  initialSort,
}: ProductsClientProps) {
  const router = useRouter();
  const confirm = useConfirm();
  const [search, setSearch] = useState(initialSearch);
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [pricingFilter, setPricingFilter] = useState(initialPricing);
  const [sort, setSort] = useState(initialSort || "newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();
  const selectAllRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const syncKey = JSON.stringify([initialSearch, initialCategory, initialStatus, initialPricing, initialSort]);
  useEffect(() => {
    setSearch(initialSearch);
    setCategoryFilter(initialCategory);
    setStatusFilter(initialStatus);
    setPricingFilter(initialPricing);
    setSort(initialSort || "newest");
    setPage(1);
    setSelected(new Set());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncKey]);

  const categoryMap = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        product.slug.toLowerCase().includes(q) ||
        product.shortDescription.toLowerCase().includes(q);
      const matchesCategory = !categoryFilter || product.categoryId === categoryFilter;
      const matchesStatus = !statusFilter || product.status === statusFilter;
      const matchesPricing = !pricingFilter || product.priceType === pricingFilter;
      return matchesSearch && matchesCategory && matchesStatus && matchesPricing;
    });
    return sortProducts(list, sort);
  }, [products, search, categoryFilter, statusFilter, pricingFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);
  const pagedIds = paged.map((product) => product.id);
  const allOnPageSelected = paged.length > 0 && paged.every((product) => selected.has(product.id));
  const filtersActive = Boolean(search.trim() || categoryFilter || statusFilter || pricingFilter);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = paged.some((product) => selected.has(product.id)) && !allOnPageSelected;
  }, [paged, selected, allOnPageSelected]);

  function changePage(next: number) {
    setPage(Math.min(totalPages, Math.max(1, next)));
    topRef.current?.scrollIntoView({ block: "start" });
  }

  function toggleOne(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllOnPage() {
    setSelected((current) => {
      const next = new Set(current);
      if (allOnPageSelected) pagedIds.forEach((id) => next.delete(id));
      else pagedIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function clearFilters() {
    setSearch("");
    setCategoryFilter("");
    setStatusFilter("");
    setPricingFilter("");
    setPage(1);
    setSelected(new Set());
  }

  function refresh() {
    startRefresh(() => router.refresh());
  }

  async function handleDuplicate(product: Product) {
    setBusy(`duplicate-${product.id}`);
    try {
      const result = await duplicateProduct(product.id);
      if (!result.ok || !result.data) {
        toast(result.error ?? "Could not duplicate the product.", "error");
        return;
      }
      toast(`“${product.name}” was duplicated as a draft.`);
      refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(product: Product) {
    const ok = await confirm({
      title: "Delete this product?",
      message: `“${product.name}” (${product.sku}) will be permanently deleted from the catalogue. This action cannot be undone.`,
      confirmLabel: "Delete Product",
      danger: true,
      icon: "delete",
    });
    if (!ok) return;
    setBusy(`delete-${product.id}`);
    try {
      const result = await deleteProduct(product.id);
      if (!result.ok) {
        toast(result.error ?? "Could not delete the product.", "error");
        return;
      }
      setSelected((current) => {
        const next = new Set(current);
        next.delete(product.id);
        return next;
      });
      toast(`“${product.name}” was deleted.`);
      refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleBulk(status: ProductStatus) {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    if (status === "draft") {
      const ok = await confirm({
        title: `Deactivate ${ids.length} product${ids.length === 1 ? "" : "s"}?`,
        message: "Selected products will be moved to Draft and hidden from the public catalogue. You can publish them again at any time.",
        confirmLabel: "Deactivate",
        icon: "unpublished",
      });
      if (!ok) return;
    }
    setBusy(`bulk-${status}`);
    try {
      const result = await bulkSetProductStatus(ids, status);
      if (!result.ok) {
        toast(result.error ?? "Could not update the selected products.", "error");
      } else if (result.error) {
        toast(result.error, "error");
      } else {
        toast(`${result.data?.updated ?? ids.length} product${ids.length === 1 ? "" : "s"} ${status === "published" ? "activated" : "deactivated"}.`);
      }
      if (result.data?.updated) setSelected(new Set());
      refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1,
  );

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Product Management"
        subtitle="Search, filter and maintain every product, price and publish status in the C.A CHRIST catalogue."
        actions={
          <Link href="/admin/products/new" className="btn btn-primary">
            <Icon name="add" />
            Add New Product
          </Link>
        }
      />

      <div ref={topRef} />
      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">All Products</h2>
            <p className="card-sub">
              {filtered.length} of {products.length} product{products.length === 1 ? "" : "s"}
              {filtersActive ? " match your filters" : " in the catalogue"}
            </p>
          </div>
          {filtersActive ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <Icon name="filter_alt_off" />
              Clear filters
            </button>
          ) : null}
        </div>

        <div className="toolbar">
          <div className="search-box">
            <Icon name="search" />
            <input
              className="input"
              type="search"
              placeholder="Search product name, SKU or slug…"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); setSelected(new Set()); }}
              aria-label="Search products"
            />
          </div>
          <select className="select filter-select" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); setSelected(new Set()); }} aria-label="Filter by category">
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          <select className="select filter-select" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); setSelected(new Set()); }} aria-label="Filter by status">
            <option value="">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
          <select className="select filter-select" value={pricingFilter} onChange={(event) => { setPricingFilter(event.target.value); setPage(1); setSelected(new Set()); }} aria-label="Filter by pricing type">
            <option value="">All Pricing Types</option>
            <option value="fixed">Fixed Price</option>
            <option value="request">Request Price</option>
          </select>
          <select className="select filter-select" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); setSelected(new Set()); }} aria-label="Sort products">
            <option value="newest">Sort: Newest first</option>
            <option value="oldest">Sort: Oldest first</option>
            <option value="name_asc">Sort: Name A–Z</option>
            <option value="price_asc">Sort: Price low to high</option>
            <option value="price_desc">Sort: Price high to low</option>
            <option value="updated">Sort: Last updated</option>
          </select>
        </div>

        {selected.size > 0 ? (
          <div className="bulk-bar">
            <strong>{selected.size} selected</strong>
            <button type="button" className="btn btn-sm btn-soft" onClick={() => handleBulk("published")} disabled={busy !== null}>
              {busy === "bulk-published" ? <span className="spinner" /> : <Icon name="publish" />}
              Activate
            </button>
            <button type="button" className="btn btn-sm btn-outline" onClick={() => handleBulk("draft")} disabled={busy !== null}>
              {busy === "bulk-draft" ? <span className="spinner" /> : <Icon name="unpublished" />}
              Deactivate
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSelected(new Set())} disabled={busy !== null}>
              Clear selection
            </button>
          </div>
        ) : null}

        {paged.length === 0 ? (
          <EmptyState
            icon="search_off"
            title={products.length === 0 ? "No products yet" : "No products match these filters"}
            text={
              products.length === 0
                ? "Add your first product to start building the C.A CHRIST catalogue."
                : "Try a different search term or clear the filters to see the full catalogue."
            }
            action={
              filtersActive ? (
                <button type="button" className="btn btn-outline btn-sm" onClick={clearFilters}>
                  <Icon name="filter_alt_off" />
                  Clear filters
                </button>
              ) : (
                <Link href="/admin/products/new" className="btn btn-primary btn-sm"><Icon name="add" />Add New Product</Link>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table table-wide" style={{ minWidth: 1040 }}>
              <thead>
                <tr>
                  <th className="check">
                    <input ref={selectAllRef} type="checkbox" checked={allOnPageSelected} onChange={toggleAllOnPage} aria-label="Select all products on this page" />
                  </th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Pricing Type</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((product) => {
                  const isSelected = selected.has(product.id);
                  return (
                    <tr key={product.id} className={isSelected ? "selected" : ""}>
                      <td className="check">
                        <input type="checkbox" checked={isSelected} onChange={() => toggleOne(product.id)} aria-label={`Select ${product.name}`} />
                      </td>
                      <td>
                        <div className="cell-main">
                          <span className="thumb">
                            {product.image ? <img src={product.image} alt="" /> : <Icon name="inventory_2" />}
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <Link href={`/admin/products/${product.id}`} className="cell-title">{truncate(product.name, 42)}</Link>
                            <span className="cell-sub mono">{product.sku}</span>
                          </span>
                        </div>
                      </td>
                      <td className="subtle" style={{ maxWidth: 170 }}>{categoryMap.get(product.categoryId) ?? "Uncategorised"}</td>
                      <td className="nowrap">
                        {product.priceType === "fixed" && product.price !== null ? (
                          <span className="mono strong" style={{ color: "var(--navy)" }}>{formatMoney(product.price, product.currency)}</span>
                        ) : (
                          <span className="subtle">—</span>
                        )}
                      </td>
                      <td><PricingBadge type={product.priceType} /></td>
                      <td><ProductStatusBadge status={product.status} /></td>
                      <td className="nowrap subtle">{formatDate(product.updatedAt)}</td>
                      <td className="text-right">
                        <div className="actions">
                          <Link href={`/admin/products/${product.id}`} className="btn btn-ghost btn-icon btn-sm" title="View product" aria-label={`View ${product.name}`}>
                            <Icon name="visibility" />
                          </Link>
                          <Link href={`/admin/products/${product.id}/edit`} className="btn btn-outline btn-icon btn-sm" title="Edit product" aria-label={`Edit ${product.name}`}>
                            <Icon name="edit" />
                          </Link>
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" title="Duplicate product" aria-label={`Duplicate ${product.name}`} onClick={() => handleDuplicate(product)} disabled={busy !== null} style={{ color: "var(--blue)" }}>
                            {busy === `duplicate-${product.id}` ? <span className="spinner" /> : <Icon name="content_copy" />}
                          </button>
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" title="Delete product" aria-label={`Delete ${product.name}`} onClick={() => handleDelete(product)} disabled={busy !== null} style={{ color: "var(--red)" }}>
                            {busy === `delete-${product.id}` ? <span className="spinner" /> : <Icon name="delete" />}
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

        {filtered.length > 0 ? (
          <div className="pagination">
            <span>
              Showing <strong className="text-navy">{(currentPage - 1) * perPage + 1}–{Math.min(currentPage * perPage, filtered.length)}</strong> of <strong className="text-navy">{filtered.length}</strong> product{filtered.length === 1 ? "" : "s"}
              {isRefreshing ? " · refreshing…" : ""}
            </span>
            <div className="pager">
              <button type="button" className="page-btn" onClick={() => changePage(currentPage - 1)} disabled={currentPage === 1} aria-label="Previous page">
                <Icon name="chevron_left" />
              </button>
              {pageNumbers.map((n, index) => {
                const previous = pageNumbers[index - 1];
                return (
                  <span key={n} className="flex items-center gap-4">
                    {previous && n - previous > 1 ? <span className="subtle" style={{ padding: "0 2px" }}>…</span> : null}
                    <button type="button" className={`page-btn ${n === currentPage ? "active" : ""}`} onClick={() => changePage(n)} aria-current={n === currentPage ? "page" : undefined}>
                      {n}
                    </button>
                  </span>
                );
              })}
              <button type="button" className="page-btn" onClick={() => changePage(currentPage + 1)} disabled={currentPage === totalPages} aria-label="Next page">
                <Icon name="chevron_right" />
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </>
  );
}
