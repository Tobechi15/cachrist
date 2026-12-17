"use client";

import Link from "next/link";
import type { Product } from "@/lib/types";
import { categoryFor, formatPrice } from "@/lib/site-data";
import { useSiteQuote } from "@/components/site/SiteChrome";

export function ProductCard({
  product,
  showAddToQuote = false,
}: {
  product: Product;
  showAddToQuote?: boolean;
}) {
  const { enquireWhatsApp, addToQuote, openQuoteDrawer } = useSiteQuote();
  const category = categoryFor(product);
  const priceLabel = formatPrice(product);

  return (
    <article className="bg-surface border border-outline rounded-md overflow-hidden flex flex-col justify-between hover:border-secondary transition-colors duration-state-change">
      <div>
        <Link
          href={`/products/${product.slug}`}
          className="block aspect-[4/3] bg-surface-container overflow-hidden border-b border-outline"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </Link>
        <div className="p-3 sm:p-5 flex flex-col gap-1.5 sm:gap-2">
          <span className="font-label text-[10px] leading-4 sm:text-label-sm text-secondary uppercase tracking-wide sm:tracking-wider">
            {category?.name ?? "Industrial Supplies"}
          </span>
          <h3 className="font-headline text-[14px] leading-5 sm:text-title-md text-primary">
            <Link href={`/products/${product.slug}`} className="hover:text-secondary transition-colors">
              {product.name}
            </Link>
          </h3>
          <p className="hidden sm:block font-body text-body-md text-on-surface-muted">
            {product.shortDescription}
          </p>
        </div>
      </div>
      <footer className="p-3 sm:p-5 pt-0 flex flex-col gap-2 sm:gap-2.5">
        <div className="pt-2.5 sm:pt-3 border-t border-outline flex flex-wrap items-center justify-between gap-1.5">
          <span
            className={
              product.priceType === "request"
                ? "font-label text-[10px] leading-4 sm:text-label-sm text-accent bg-accent-container px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-sm"
                : "font-label text-[10px] leading-4 sm:text-label-sm text-primary bg-primary-container px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-sm tabular-nums"
            }
          >
            {priceLabel}
          </span>
          <span className="hidden sm:inline font-mono text-mono-md text-on-surface-muted">
            {product.sku}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex items-center justify-center px-2.5 py-2 rounded-sm border border-primary text-primary font-label text-label-sm sm:text-label-lg hover:bg-primary-container transition-colors duration-state-change"
          >
            View Details
          </Link>
          <button
            type="button"
            onClick={() => enquireWhatsApp(product.name, 1, priceLabel)}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-sm sm:text-label-lg hover:bg-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px] sm:text-body-lg" aria-hidden="true">
              chat
            </span>
            <span>WhatsApp</span>
          </button>
        </div>
        {showAddToQuote && (
          <button
            type="button"
            onClick={() => {
              addToQuote({ name: product.name, qty: 1, price: priceLabel });
              openQuoteDrawer();
            }}
            className="w-full inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 py-2 rounded-sm bg-surface-subtle border border-outline text-primary font-label text-label-sm hover:bg-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] sm:text-body-lg" aria-hidden="true">
              add_shopping_cart
            </span>
            <span className="sm:hidden">Add to Quote</span>
            <span className="hidden sm:inline">Add to Quote List</span>
          </button>
        )}
      </footer>
    </article>
  );
}
