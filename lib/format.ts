import type { Availability, Currency, EnquiryStatus, MediaType, Product } from "@/lib/types";

export const CURRENCY_SYMBOL: Record<Currency, string> = { NGN: "₦", USD: "$" };

export function formatMoney(value: number | null | undefined, currency: Currency = "NGN"): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "Request Price";
  const amount = Number(value);
  const decimals = Number.isInteger(amount) ? 0 : 2;
  return `${CURRENCY_SYMBOL[currency] ?? currency}${amount.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function productPriceLabel(product: Pick<Product, "priceType" | "price" | "currency">): string {
  if (product.priceType === "request" || product.price === null || product.price === undefined) return "Request Price";
  return formatMoney(product.price, product.currency);
}

export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  }).format(date);
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" }).format(date);
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

/** Converts a Nigerian local number (0803...) or international number to WhatsApp digits (234803...). */
export function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  if (digits.startsWith("234")) return digits;
  return digits;
}

export function waLink(phone: string, message: string): string {
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(message)}`;
}

export const STATUS_LABELS: Record<EnquiryStatus, string> = {
  New: "New",
  Contacted: "Contacted",
  Quoted: "Quoted",
  Completed: "Completed",
  Cancelled: "Cancelled",
};

export const ENQUIRY_STATUSES: EnquiryStatus[] = ["New", "Contacted", "Quoted", "Completed", "Cancelled"];

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  in_stock: "In Stock",
  low_stock: "Low Stock",
  out_of_stock: "Out of Stock",
  made_to_order: "Made to Order",
};

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  product: "Product Image",
  category: "Category Image",
  banner: "Homepage Banner",
  branding: "Logo & Branding",
  other: "Other",
};

export const MEDIA_TYPE_FOLDER: Record<MediaType, string> = {
  product: "products",
  category: "categories",
  banner: "banners",
  branding: "branding",
  other: "general",
};

export function totalQuantity(products: { quantity: number }[]): number {
  return products.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

export function truncate(value: string, length = 48): string {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1).trimEnd()}…`;
}
