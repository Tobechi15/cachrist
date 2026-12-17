"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { SITE_CONTACT, siteProducts, whatsAppLink } from "@/lib/site-data";
import { SiteLogo } from "@/components/site/SiteLogo";

export type QuoteItem = { name: string; qty: number; price: string };

type SiteQuoteContextValue = {
  openQuoteModal: (productName?: string) => void;
  openQuoteDrawer: () => void;
  addToQuote: (item: QuoteItem) => void;
  enquireWhatsApp: (productName: string, qty?: number, priceLabel?: string) => void;
};

const SiteQuoteContext = createContext<SiteQuoteContextValue | null>(null);

export function useSiteQuote(): SiteQuoteContextValue {
  const ctx = useContext(SiteQuoteContext);
  if (!ctx) throw new Error("useSiteQuote must be used inside SiteChrome");
  return ctx;
}

const NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/products", label: "Products" },
  { href: "/#services", label: "Our Services" },
  { href: "/contact", label: "Contact Us" },
];

const QUOTE_STORAGE_KEY = "cac_quote_list";

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quoteList, setQuoteList] = useState<QuoteItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [modalProduct, setModalProduct] = useState("");
  const [modalQty, setModalQty] = useState("1");
  const [modalNotes, setModalNotes] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(QUOTE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setQuoteList(parsed);
      }
    } catch {
      // ignore malformed local storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(quoteList));
    } catch {
      // storage may be unavailable
    }
  }, [quoteList, hydrated]);

  useEffect(() => {
    setMobileOpen(false);
    setDrawerOpen(false);
  }, [pathname]);

  const openQuoteModal = useCallback((productName?: string) => {
    if (productName) {
      setModalProduct(productName);
    } else {
      setModalProduct((current) => current || siteProducts[0]?.name || "");
    }
    setQuoteOpen(true);
    setMobileOpen(false);
  }, []);

  const openQuoteDrawer = useCallback(() => {
    setDrawerOpen(true);
    setMobileOpen(false);
  }, []);

  const addToQuote = useCallback((item: QuoteItem) => {
    setQuoteList((prev) => {
      const existing = prev.findIndex((i) => i.name === item.name);
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = { ...next[existing], qty: next[existing].qty + item.qty };
        return next;
      }
      return [...prev, item];
    });
  }, []);

  const enquireWhatsApp = useCallback(
    (productName: string, qty = 1, priceLabel = "Request Price") => {
      const msg = `Hello ${SITE_CONTACT.name}, I am interested in the following product:\nProduct: ${productName} Quantity: ${qty} Price: ${priceLabel}\nPlease provide more information and a quotation.`;
      window.open(whatsAppLink(msg), "_blank", "noopener");
    },
    [],
  );

  const removeQuoteItem = (idx: number) => {
    setQuoteList((prev) => prev.filter((_, i) => i !== idx));
  };

  const submitSingleQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const notes = modalNotes.trim();
    let msg = `Hello ${SITE_CONTACT.name}, I am interested in the following product:\nProduct: ${modalProduct} Quantity: ${modalQty} Price: Request Price`;
    if (notes) msg += `\nAdditional Requirements: ${notes}`;
    msg += "\nPlease provide more information and a quotation.";
    window.open(whatsAppLink(msg), "_blank", "noopener");
    setQuoteOpen(false);
    setModalNotes("");
  };

  const sendQuoteListToWhatsApp = () => {
    if (!quoteList.length) {
      openQuoteModal("");
      setDrawerOpen(false);
      return;
    }
    const lines = quoteList
      .map((i, idx) => `${idx + 1}. ${i.name} — Qty: ${i.qty} (${i.price})`)
      .join("\n");
    const msg = `Hello ${SITE_CONTACT.name}, I would like to request a quotation for the following items:\n${lines}\nPlease provide availability and pricing.`;
    window.open(whatsAppLink(msg), "_blank", "noopener");
  };

  const quoteCount = quoteList.reduce((acc, i) => acc + i.qty, 0);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const contextValue = useMemo(
    () => ({ openQuoteModal, openQuoteDrawer, addToQuote, enquireWhatsApp }),
    [openQuoteModal, openQuoteDrawer, addToQuote, enquireWhatsApp],
  );

  return (
    <SiteQuoteContext.Provider value={contextValue}>
      <div className="site-root bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col">
        {/* Top Utility Bar */}
        <div className="bg-surface-dark text-on-surface-dark border-b border-outline-strong/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-4 text-label-sm font-label">
              <a
                href={`tel:${SITE_CONTACT.phone1}`}
                className="inline-flex items-center gap-1.5 text-on-surface-dark-muted hover:text-on-surface-dark transition-colors duration-state-change tabular-nums"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  call
                </span>
                <span>{SITE_CONTACT.phone1}</span>
              </a>
              <a
                href={`mailto:${SITE_CONTACT.email}`}
                className="hidden sm:inline-flex items-center gap-1.5 text-on-surface-dark-muted hover:text-on-surface-dark transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  mail
                </span>
                <span>{SITE_CONTACT.email}</span>
              </a>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-label text-label-sm text-on-surface-dark-muted hidden md:inline">
                {SITE_CONTACT.location}
              </span>
              <a
                href={whatsAppLink(`Hello ${SITE_CONTACT.name}, I have an enquiry.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-label text-label-sm text-on-whatsapp bg-whatsapp px-2.5 py-0.5 rounded-sm hover:bg-secondary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  chat
                </span>
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </div>
        </div>

        {/* Sticky Primary Navigation */}
        <header className="sticky top-0 z-40 bg-surface border-b border-outline">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-3 shrink-0">
              <SiteLogo className="w-10 h-10 shrink-0" />
              <div className="flex flex-col">
                <span className="font-headline text-title-md text-primary leading-tight tracking-tight">
                  {SITE_CONTACT.name}
                </span>
                <span className="font-label text-label-sm text-on-surface-muted hidden sm:block">
                  {SITE_CONTACT.tagline}
                </span>
              </div>
            </Link>

            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    isActive(item.href)
                      ? "font-label text-label-lg text-accent border-b-2 border-accent py-1"
                      : "font-label text-label-lg text-on-surface hover:text-secondary transition-colors duration-state-change py-1"
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={openQuoteDrawer}
                aria-label="Open quotation list"
                className="relative inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm border border-outline text-primary bg-surface-subtle hover:bg-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  request_quote
                </span>
                <span className="hidden sm:inline font-label text-label-lg">Quote List</span>
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-primary text-on-primary font-mono text-label-sm tabular-nums">
                  {quoteCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openQuoteModal("")}
                className="hidden sm:inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-accent text-on-accent font-label text-label-lg hover:bg-on-accent-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Request a Quote
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open mobile menu"
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-sm border border-outline text-primary bg-surface hover:bg-surface-subtle transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  menu
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 bg-surface-dark/60 lg:hidden">
            <div className="fixed inset-y-0 right-0 w-full max-w-xs bg-surface border-l border-outline flex flex-col justify-between p-6 overflow-y-auto">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-outline pb-4">
                  <span className="font-headline text-title-md text-primary">Navigation</span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close mobile menu"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-sm border border-outline text-on-surface bg-surface hover:bg-surface-subtle"
                  >
                    <span className="material-symbols-outlined text-title-md">close</span>
                  </button>
                </div>
                <nav className="flex flex-col gap-3">
                  {NAV.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={
                        isActive(item.href)
                          ? "px-3 py-2.5 rounded-sm bg-primary-container text-primary font-label text-label-lg"
                          : "px-3 py-2.5 rounded-sm text-on-surface hover:bg-surface-subtle font-label text-label-lg"
                      }
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>
              <div className="pt-6 border-t border-outline flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => openQuoteModal("")}
                  className="w-full inline-flex items-center justify-center px-4 py-3 rounded-sm bg-accent text-on-accent font-label text-label-lg"
                >
                  Request a Quote
                </button>
                <a
                  href={whatsAppLink(`Hello ${SITE_CONTACT.name}, I have an enquiry.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-lg"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chat
                  </span>
                  <span>WhatsApp: {SITE_CONTACT.whatsappDisplay}</span>
                </a>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1">{children}</main>

        {/* Corporate Footer */}
        <footer className="bg-surface-dark text-on-surface-dark border-t border-outline-strong/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <SiteLogo className="w-8 h-8 shrink-0" />
                  <span className="font-headline text-title-md text-on-surface-dark">
                    {SITE_CONTACT.name}
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface-dark-muted">
                  Wholly indigenous Nigerian supplier of marine ropes, mooring ropes, safety
                  equipment, oil tools, welding equipment, and industrial materials.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="font-headline text-title-md text-on-surface-dark">Quick Links</h3>
                <ul className="flex flex-col gap-2 font-body text-body-md text-on-surface-dark-muted">
                  <li>
                    <Link href="/" className="hover:text-on-surface-dark transition-colors">
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link href="/about" className="hover:text-on-surface-dark transition-colors">
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link href="/products" className="hover:text-on-surface-dark transition-colors">
                      Product Catalogue
                    </Link>
                  </li>
                  <li>
                    <Link href="/#services" className="hover:text-on-surface-dark transition-colors">
                      Our Services
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" className="hover:text-on-surface-dark transition-colors">
                      Contact Us
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="font-headline text-title-md text-on-surface-dark">
                  Product Categories
                </h3>
                <ul className="flex flex-col gap-2 font-body text-body-md text-on-surface-dark-muted">
                  <li>
                    <Link
                      href="/products?category=Marine+%26+Mooring+Ropes"
                      className="hover:text-on-surface-dark transition-colors"
                    >
                      Marine &amp; Mooring Ropes
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products?category=Marine+Safety+Equipment"
                      className="hover:text-on-surface-dark transition-colors"
                    >
                      Marine Safety Equipment
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products?category=Safety+%26+Marine+Wear"
                      className="hover:text-on-surface-dark transition-colors"
                    >
                      Safety &amp; Marine Wear
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products?category=Oilfield+Tools+%26+Equipment"
                      className="hover:text-on-surface-dark transition-colors"
                    >
                      Oilfield Tools &amp; Equipment
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/products?category=Welding+Equipment"
                      className="hover:text-on-surface-dark transition-colors"
                    >
                      Welding &amp; Industrial Supplies
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="font-headline text-title-md text-on-surface-dark">
                  Offices &amp; Contact
                </h3>
                <div className="flex flex-col gap-2 font-body text-body-md text-on-surface-dark-muted">
                  <p>
                    <strong className="text-on-surface-dark">Corporate Office:</strong>{" "}
                    {SITE_CONTACT.corporateOffice}
                  </p>
                  <p>
                    <strong className="text-on-surface-dark">Branch Office:</strong>{" "}
                    {SITE_CONTACT.branchOffice}
                  </p>
                  <p className="tabular-nums">
                    <strong className="text-on-surface-dark">Phone:</strong>{" "}
                    <a href={`tel:${SITE_CONTACT.phone1}`} className="hover:text-on-surface-dark">
                      {SITE_CONTACT.phone1}
                    </a>
                    ,{" "}
                    <a href={`tel:${SITE_CONTACT.phone2}`} className="hover:text-on-surface-dark">
                      {SITE_CONTACT.phone2}
                    </a>
                  </p>
                  <p>
                    <strong className="text-on-surface-dark">Email:</strong>{" "}
                    <a href={`mailto:${SITE_CONTACT.email}`} className="hover:text-on-surface-dark">
                      {SITE_CONTACT.email}
                    </a>
                  </p>
                  <a
                    href={whatsAppLink(`Hello ${SITE_CONTACT.name}, I have an enquiry.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-on-whatsapp bg-whatsapp self-start px-3 py-1.5 rounded-sm font-label text-label-sm mt-1"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      chat
                    </span>
                    WhatsApp: {SITE_CONTACT.whatsappDisplay}
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-outline-strong/20 flex flex-col sm:flex-row items-center justify-between gap-4 font-body text-body-md text-on-surface-dark-muted">
              <p>© 2026 {SITE_CONTACT.name}. All rights reserved.</p>
              <p>Quality Products. Reliable Supply. Customer Satisfaction.</p>
            </div>
          </div>
        </footer>

        {/* Floating WhatsApp Button */}
        <a
          href={whatsAppLink(`Hello ${SITE_CONTACT.name}, I have an enquiry.`)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat with ${SITE_CONTACT.name} on WhatsApp`}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-whatsapp text-on-whatsapp font-label text-label-lg border-2 border-surface hover:bg-primary transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            chat
          </span>
          <span className="hidden sm:inline">WhatsApp Us</span>
        </a>

        {/* Request a Quote Modal */}
        {quoteOpen && (
          <div className="fixed inset-0 z-50 bg-surface-dark/60 flex items-center justify-center p-4">
            <div className="bg-surface border border-outline rounded-md w-full max-w-lg p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-outline pb-3">
                <h2 className="font-headline text-headline-sm text-primary">
                  Request a Quotation via WhatsApp
                </h2>
                <button
                  type="button"
                  onClick={() => setQuoteOpen(false)}
                  aria-label="Close quotation modal"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-sm border border-outline text-on-surface hover:bg-surface-subtle"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>
              <form onSubmit={submitSingleQuote} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-primary">Select Product</span>
                  <select
                    required
                    value={modalProduct}
                    onChange={(e) => setModalProduct(e.target.value)}
                    className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                  >
                    {siteProducts.map((product) => (
                      <option key={product.id} value={product.name}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-primary">Quantity Required</span>
                  <input
                    type="number"
                    min={1}
                    value={modalQty}
                    onChange={(e) => setModalQty(e.target.value)}
                    required
                    className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-primary">
                    Additional Requirements (Diameter, Length, Delivery Location)
                  </span>
                  <textarea
                    rows={3}
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    placeholder="e.g. 48mm diameter, 220m coils, delivery to Onne Port"
                    className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-lg hover:bg-primary transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chat
                  </span>
                  <span>Send Quote Request to WhatsApp</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Quotation List Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 bg-surface-dark/60 flex justify-end">
            <div className="w-full max-w-md bg-surface border-l border-outline h-full flex flex-col justify-between p-6 overflow-y-auto">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-outline pb-3">
                  <h2 className="font-headline text-headline-sm text-primary">Quotation List</h2>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close quotation list"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-sm border border-outline text-on-surface hover:bg-surface-subtle"
                  >
                    <span className="material-symbols-outlined text-title-md">close</span>
                  </button>
                </div>
                <div className="flex flex-col gap-3">
                  {!quoteList.length ? (
                    <p className="font-body text-body-md text-on-surface-muted py-6 text-center">
                      Your quotation list is empty. Browse our Product Catalogue to add items.
                    </p>
                  ) : (
                    quoteList.map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="border border-outline rounded-sm p-3 flex items-center justify-between gap-3 bg-surface-subtle"
                      >
                        <div className="min-w-0">
                          <p className="font-headline text-title-md text-primary truncate">
                            {item.name}
                          </p>
                          <p className="font-body text-body-md text-on-surface-muted tabular-nums">
                            Qty: {item.qty} • {item.price}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeQuoteItem(idx)}
                          aria-label="Remove item"
                          className="text-accent hover:text-on-accent-container p-1"
                        >
                          <span className="material-symbols-outlined text-title-md">delete</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="pt-4 border-t border-outline flex flex-col gap-2 mt-6">
                <button
                  type="button"
                  onClick={sendQuoteListToWhatsApp}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-lg hover:bg-primary transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chat
                  </span>
                  <span>Send Full List via WhatsApp</span>
                </button>
                <Link
                  href="/products"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full inline-flex items-center justify-center px-5 py-3 rounded-sm border border-primary text-primary font-label text-label-lg hover:bg-primary-container"
                >
                  Continue Browsing Products
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </SiteQuoteContext.Provider>
  );
}
