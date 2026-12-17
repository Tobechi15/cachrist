"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/site/ProductCard";
import { useSiteQuote } from "@/components/site/SiteChrome";
import { siteCategories, siteProducts } from "@/lib/site-data";

type SortMode = "featured" | "az" | "za" | "category";

export function ProductsClient({ initialCategory }: { initialCategory?: string }) {
  const { openQuoteModal } = useSiteQuote();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory || "All");
  const [sort, setSort] = useState<SortMode>("featured");
  const [filterOpen, setFilterOpen] = useState(false);

  const normalize = (value: string) => value.trim().toLowerCase();

  const isAll = normalize(category) === "all" || !category;

  const filtered = useMemo(() => {
    const q = normalize(search);
    let items = siteProducts.filter((product) => {
      const cat = siteCategories.find((c) => c.id === product.categoryId);
      const matchesCategory =
        isAll ||
        normalize(cat?.name ?? "") === normalize(category) ||
        normalize(cat?.slug ?? "") === normalize(category);
      const haystack = `${product.name} ${product.sku} ${product.shortDescription} ${cat?.name ?? ""}`;
      const matchesSearch = !q || normalize(haystack).includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sort === "az") {
      items = [...items].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === "za") {
      items = [...items].sort((a, b) => b.name.localeCompare(a.name));
    } else if (sort === "category") {
      items = [...items].sort((a, b) => {
        const ca = siteCategories.find((c) => c.id === a.categoryId)?.displayOrder ?? 99;
        const cb = siteCategories.find((c) => c.id === b.categoryId)?.displayOrder ?? 99;
        return ca - cb || a.name.localeCompare(b.name);
      });
    } else {
      items = [...items].sort((a, b) => {
        const rope = a.categoryId === "cat-rope" ? -1 : 0;
        const ropeB = b.categoryId === "cat-rope" ? -1 : 0;
        return rope - ropeB;
      });
    }
    return items;
  }, [search, category, sort, isAll]);

  const activeLabel = isAll
    ? "All Categories"
    : siteCategories.find(
        (c) =>
          normalize(c.name) === normalize(category) || normalize(c.slug) === normalize(category),
      )?.name ?? category;

  const countFor = (catName: string) => {
    if (catName === "All") return siteProducts.length;
    return siteProducts.filter(
      (p) => siteCategories.find((c) => c.id === p.categoryId)?.name === catName,
    ).length;
  };

  const categoryList = (
    <div className="flex flex-col gap-1">
      {["All", ...siteCategories.map((c) => c.name)].map((name) => {
        const active = normalize(category) === normalize(name) || (isAll && name === "All");
        return (
          <button
            key={name}
            type="button"
            onClick={() => {
              setCategory(name);
              setFilterOpen(false);
            }}
            className={
              active
                ? "flex items-center justify-between gap-2 px-3 py-2.5 rounded-sm bg-primary text-on-primary font-label text-label-lg text-left"
                : "flex items-center justify-between gap-2 px-3 py-2.5 rounded-sm text-on-surface hover:bg-surface-subtle font-label text-label-lg text-left"
            }
          >
            <span>{name}</span>
            <span
              className={
                active
                  ? "font-mono text-label-sm text-on-surface-dark-muted tabular-nums"
                  : "font-mono text-label-sm text-on-surface-muted tabular-nums"
              }
            >
              {countFor(name)}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <section className="bg-primary text-on-primary py-10 sm:py-12 border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm bg-accent text-on-accent px-2.5 py-1 rounded-sm self-start uppercase tracking-wider">
              B2B Industrial Catalogue
            </span>
            <h1 className="font-headline text-display-lg-mobile sm:text-headline-lg text-on-primary">
              Our Products
            </h1>
            <p className="font-body text-body-lg text-on-surface-dark-muted max-w-3xl">
              Browse our marine &amp; mooring ropes, marine safety equipment, safety wear,
              oilfield tools, welding equipment, and industrial materials. Add multiple items to
              your Quotation List or enquire directly on WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-surface p-3 rounded-md border border-outline">
            <div className="md:col-span-6 relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined absolute left-3 text-on-surface-muted text-title-md"
              >
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products by name, SKU or category..."
                className="w-full rounded-sm border border-outline-strong bg-surface pl-10 pr-4 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none"
              />
            </div>
            <div className="md:col-span-3 flex items-center">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortMode)}
                aria-label="Sort products"
                className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="featured">Sort: Marine Ropes First</option>
                <option value="az">Sort: Name (A – Z)</option>
                <option value="za">Sort: Name (Z – A)</option>
                <option value="category">Sort: By Category</option>
              </select>
            </div>
            <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-2">
              <button
                type="button"
                onClick={() => setFilterOpen(true)}
                className="lg:hidden flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-primary text-on-primary font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  filter_list
                </span>
                <span>Categories</span>
              </button>
              <span className="font-mono text-mono-md text-on-surface-muted tabular-nums px-2">
                {filtered.length} {filtered.length === 1 ? "item" : "items"}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-12 bg-surface-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <aside className="hidden lg:block lg:col-span-3 bg-surface border border-outline rounded-md p-5 sticky top-24">
              <h2 className="font-headline text-title-md text-primary pb-3 border-b border-outline mb-3">
                Product Categories
              </h2>
              {categoryList}
              <div className="mt-6 pt-4 border-t border-outline">
                <p className="font-body text-body-md text-on-surface-muted mb-3">
                  Need a custom or unlisted industrial item?
                </p>
                <button
                  type="button"
                  onClick={() => openQuoteModal("")}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-accent text-on-accent font-label text-label-lg hover:bg-on-accent-container transition-colors duration-state-change"
                >
                  Request Custom Quote
                </button>
              </div>
            </aside>

            <div className="lg:col-span-9 flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-outline rounded-sm px-4 py-2.5">
                <span className="font-label text-label-lg text-primary">{activeLabel}</span>
                <button
                  type="button"
                  onClick={() => {
                    setCategory("All");
                    setSearch("");
                  }}
                  className="font-label text-label-sm text-secondary hover:text-primary"
                >
                  Reset Filters
                </button>
              </div>

              {filtered.length === 0 ? (
                <div className="bg-surface border border-outline rounded-md p-10 text-center flex flex-col items-center gap-3">
                  <span
                    className="material-symbols-outlined text-secondary text-headline-lg"
                    aria-hidden="true"
                  >
                    search_off
                  </span>
                  <h2 className="font-headline text-headline-sm text-primary">
                    No matching products
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted max-w-md">
                    Try a different search term or category, or send us your requirement on
                    WhatsApp and we will source it for you.
                  </p>
                  <button
                    type="button"
                    onClick={() => openQuoteModal("")}
                    className="mt-1 inline-flex items-center justify-center px-5 py-2.5 rounded-sm bg-accent text-on-accent font-label text-label-lg hover:bg-on-accent-container"
                  >
                    Request Custom Quote
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6 items-stretch">
                  {filtered.map((product) => (
                    <ProductCard key={product.id} product={product} showAddToQuote />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {filterOpen && (
        <div className="fixed inset-0 z-50 bg-surface-dark/60 lg:hidden">
          <div className="fixed inset-y-0 left-0 w-full max-w-xs bg-surface border-r border-outline p-6 flex flex-col justify-between overflow-y-auto">
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-outline pb-4">
                <span className="font-headline text-title-md text-primary">Product Categories</span>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  aria-label="Close category filter"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-sm border border-outline text-on-surface hover:bg-surface-subtle"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>
              {categoryList}
            </div>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setSearch("");
                setFilterOpen(false);
              }}
              className="w-full inline-flex items-center justify-center px-4 py-3 rounded-sm border border-primary text-primary font-label text-label-lg"
            >
              Reset Filters
            </button>
          </div>
        </div>
      )}
    </>
  );
}
