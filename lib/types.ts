export type ID = string;

export type ProductStatus = "draft" | "published";
export type PriceType = "fixed" | "request";
export type Currency = "NGN" | "USD";
export type Availability = "in_stock" | "low_stock" | "out_of_stock" | "made_to_order";

export interface Specification {
  key: string;
  value: string;
}

export interface Product {
  id: ID;
  name: string;
  slug: string;
  sku: string;
  categoryId: ID;
  shortDescription: string;
  description: string;
  priceType: PriceType;
  price: number | null;
  previousPrice: number | null;
  currency: Currency;
  availability: Availability;
  status: ProductStatus;
  featured: boolean;
  showOnHomepage: boolean;
  specs: Specification[];
  image: string;
  gallery: string[];
  createdAt: string;
  updatedAt: string;
}

export type ProductInput = Omit<Product, "id" | "createdAt" | "updatedAt">;

export interface Category {
  id: ID;
  name: string;
  slug: string;
  description: string;
  image: string;
  displayOrder: number;
  status: "active" | "inactive";
  createdAt: string;
}

export type CategoryInput = Omit<Category, "id" | "createdAt">;

export interface CategoryWithCount extends Category {
  productCount: number;
  activeProductCount: number;
}

export type EnquiryStatus = "New" | "Contacted" | "Quoted" | "Completed" | "Cancelled";

export interface EnquiryProduct {
  productId?: string;
  name: string;
  quantity: number;
}

export interface EnquiryNote {
  text: string;
  date: string;
}

export interface EnquiryFollowUp {
  type: "created" | "status" | "note" | "quotation" | "completed" | "cancelled";
  text: string;
  date: string;
}

export interface Quotation {
  amount: number;
  currency: Currency;
  note: string;
  date: string;
}

export interface Enquiry {
  id: ID;
  ref: string;
  customerName: string;
  phone: string;
  email: string;
  products: EnquiryProduct[];
  requirements: string;
  notes: EnquiryNote[];
  followUps: EnquiryFollowUp[];
  quotation: Quotation | null;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryInput {
  customerName: string;
  phone: string;
  email: string;
  products: EnquiryProduct[];
  requirements: string;
  date?: string;
}

export type MediaType = "product" | "category" | "banner" | "branding" | "other";

export interface MediaItem {
  id: ID;
  name: string;
  url: string;
  key: string | null;
  type: MediaType;
  sizeLabel: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface MediaWithUsage extends MediaItem {
  used: boolean;
  usedIn: string[];
}

export interface CompanyData {
  name: string;
  corporateOffice: string;
  branchOffice: string;
  phones: string[];
  email: string;
  whatsapp: string;
}

export interface GeneralSettings {
  companyName: string;
  websiteName: string;
  logo: string;
  favicon: string;
  currency: Currency;
  timezone: string;
}

export interface CatalogueSettings {
  perPage: number;
  showPrices: boolean;
  sortOrder: "newest" | "name_asc" | "price_asc" | "price_desc" | "updated";
  enableEnquiries: boolean;
  featuredLimit: number;
}

export interface WhatsAppSettings {
  number: string;
  productMessage: string;
  quotationMessage: string;
  orderMessage: string;
}

export interface SettingsData {
  general: GeneralSettings;
  catalogue: CatalogueSettings;
  whatsapp: WhatsAppSettings;
}

export interface AdminUser {
  id: ID;
  name: string;
  email: string;
  avatar: string;
  createdAt: string;
}

export interface AdminUpdateInput {
  name: string;
  email: string;
  avatar: string;
  currentPassword?: string;
  newPassword?: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}
