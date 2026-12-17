import { SITE_IMAGES, seedCategories, seedProducts } from "@/lib/seed";
import type { Category, Product } from "@/lib/types";

export const SITE_CONTACT = {
  name: "C.A CHRIST NIG. LIMITED",
  tagline: "Marine, Oil & Gas Industrial Supplies",
  phone1: "08036694473",
  phone2: "08087429151",
  email: "c.achrist2009@yahoo.com",
  whatsapp: "2348036694473",
  whatsappDisplay: "08036694473",
  location: "Port Harcourt, Rivers State, Nigeria",
  corporateOffice:
    "No. PS42 Abuja Line, Mile 3 Market, Diobu, Port Harcourt, Rivers State.",
  branchOffice:
    "Zone C, PHCC 051, Finished Building Materials Line, Mile 3 Market, Diobu, Port Harcourt, Rivers State.",
  hours: "Monday – Saturday: 8:00 AM – 6:00 PM (WAT)",
} as const;

export const SITE_IMAGES_PUBLIC = SITE_IMAGES;

export const siteCategories: Category[] = seedCategories
  .filter((category) => category.status === "active")
  .sort((a, b) => a.displayOrder - b.displayOrder);

export const siteProducts: Product[] = seedProducts.filter(
  (product) => product.status === "published",
);

export const featuredProducts: Product[] = siteProducts.filter(
  (product) => product.featured || product.showOnHomepage,
);

export function categoryFor(product: Product): Category | undefined {
  return siteCategories.find((category) => category.id === product.categoryId);
}

export function formatPrice(product: Product): string {
  if (product.priceType === "request" || product.price == null) return "Request Price";
  return `₦${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(product.price)}`;
}

export function whatsAppLink(message: string): string {
  return `https://wa.me/${SITE_CONTACT.whatsapp}?text=${encodeURIComponent(message)}`;
}
