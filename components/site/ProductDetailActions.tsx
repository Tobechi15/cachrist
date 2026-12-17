"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { useSiteQuote } from "@/components/site/SiteChrome";
import { formatPrice } from "@/lib/site-data";

export function ProductDetailActions({ product }: { product: Product }) {
  const { openQuoteDrawer, addToQuote, enquireWhatsApp } = useSiteQuote();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const priceLabel = formatPrice(product);

  const adjustQty = (delta: number) => setQty((current) => Math.max(1, current + delta));

  return (
    <div className="pt-4 border-t border-outline flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <span className="font-label text-label-lg text-primary">Quantity (Coils / Units):</span>
        <div className="inline-flex items-center border border-outline-strong rounded-sm bg-surface">
          <button
            type="button"
            onClick={() => adjustQty(-1)}
            aria-label="Decrease quantity"
            className="w-10 h-10 inline-flex items-center justify-center text-primary hover:bg-surface-subtle font-headline text-title-md"
          >
            -
          </button>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
            aria-label="Quantity"
            className="w-16 text-center border-x border-outline-strong py-2 font-mono text-mono-md text-on-surface tabular-nums focus:outline-none"
          />
          <button
            type="button"
            onClick={() => adjustQty(1)}
            aria-label="Increase quantity"
            className="w-10 h-10 inline-flex items-center justify-center text-primary hover:bg-surface-subtle font-headline text-title-md"
          >
            +
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => enquireWhatsApp(product.name, qty, priceLabel)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-lg hover:bg-primary transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            chat
          </span>
          <span>Order via WhatsApp</span>
        </button>
        <button
          type="button"
          onClick={() => {
            addToQuote({ name: product.name, qty, price: priceLabel });
            setAdded(true);
            openQuoteDrawer();
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-sm bg-accent text-on-accent font-label text-label-lg hover:bg-on-accent-container transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            request_quote
          </span>
          <span>Request Quotation</span>
        </button>
      </div>

      {added && (
        <p className="font-label text-label-sm text-success">
          Added to your Quotation List! You can review or send it from the header.
        </p>
      )}
    </div>
  );
}
