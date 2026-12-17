import { ensureDatabase, getSql } from "@/lib/db";
import { seedCompany, seedSettings } from "@/lib/seed";
import type {
  AdminUser,
  Category,
  CategoryWithCount,
  CompanyData,
  Enquiry,
  MediaItem,
  MediaType,
  MediaWithUsage,
  Product,
  SettingsData,
} from "@/lib/types";

type Row = Record<string, unknown>;

function iso(value: unknown): string {
  if (!value) return new Date().toISOString();
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function json<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

export function mapCategory(row: Row): Category {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    description: String(row.description ?? ""),
    image: String(row.image ?? ""),
    displayOrder: Number(row.display_order ?? 0),
    status: row.status === "inactive" ? "inactive" : "active",
    createdAt: iso(row.created_at),
  };
}

export function mapProduct(row: Row): Product {
  const price = num(row.price);
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    sku: String(row.sku ?? ""),
    categoryId: String(row.category_id ?? ""),
    shortDescription: String(row.short_description ?? ""),
    description: String(row.description ?? ""),
    priceType: row.price_type === "fixed" ? "fixed" : "request",
    price,
    previousPrice: num(row.previous_price),
    currency: row.currency === "USD" ? "USD" : "NGN",
    availability:
      row.availability === "low_stock" || row.availability === "out_of_stock" || row.availability === "made_to_order"
        ? row.availability
        : "in_stock",
    status: row.status === "published" ? "published" : "draft",
    featured: Boolean(row.featured),
    showOnHomepage: Boolean(row.show_on_homepage),
    specs: json(row.specs, []),
    image: String(row.image ?? ""),
    gallery: json(row.gallery, []),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function mapEnquiry(row: Row): Enquiry {
  return {
    id: String(row.id),
    ref: String(row.ref ?? ""),
    customerName: String(row.customer_name ?? ""),
    phone: String(row.phone ?? ""),
    email: String(row.email ?? ""),
    products: json(row.products, []),
    requirements: String(row.requirements ?? ""),
    notes: json(row.notes, []),
    followUps: json(row.follow_ups, []),
    quotation: json(row.quotation, null),
    status: (["New", "Contacted", "Quoted", "Completed", "Cancelled"].includes(String(row.status)) ? row.status : "New") as Enquiry["status"],
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function mapMedia(row: Row): MediaItem {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    url: String(row.url ?? ""),
    key: row.key ? String(row.key) : null,
    type: (["product", "category", "banner", "branding", "other"].includes(String(row.type)) ? row.type : "other") as MediaType,
    sizeLabel: String(row.size_label ?? ""),
    width: Number(row.width ?? 0),
    height: Number(row.height ?? 0),
    createdAt: iso(row.created_at),
  };
}

function mapAdminRow(row: Row): AdminUser {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    avatar: String(row.avatar ?? ""),
    createdAt: iso(row.created_at),
  };
}

export async function getCategories(): Promise<Category[]> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`SELECT * FROM categories ORDER BY display_order ASC, name ASC`) as Row[];
  return rows.map(mapCategory);
}

export async function getCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`
    SELECT c.*,
      COUNT(p.id)::int AS product_count,
      COUNT(p.id) FILTER (WHERE p.status = 'published')::int AS active_product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.display_order ASC, c.name ASC
  `) as Row[];
  return rows.map((row) => ({
    ...mapCategory(row),
    productCount: Number(row.product_count ?? 0),
    activeProductCount: Number(row.active_product_count ?? 0),
  }));
}

export async function getCategory(id: string): Promise<Category | null> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`SELECT * FROM categories WHERE id = ${id} LIMIT 1`) as Row[];
  return rows[0] ? mapCategory(rows[0]) : null;
}

export async function getProducts(): Promise<Product[]> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`SELECT * FROM products ORDER BY created_at DESC, name ASC`) as Row[];
  return rows.map(mapProduct);
}

export async function getProduct(id: string): Promise<Product | null> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`SELECT * FROM products WHERE id = ${id} LIMIT 1`) as Row[];
  return rows[0] ? mapProduct(rows[0]) : null;
}

export async function getEnquiries(): Promise<Enquiry[]> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`SELECT * FROM enquiries ORDER BY created_at DESC`) as Row[];
  return rows.map(mapEnquiry);
}

export async function getEnquiry(id: string): Promise<Enquiry | null> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`SELECT * FROM enquiries WHERE id = ${id} LIMIT 1`) as Row[];
  return rows[0] ? mapEnquiry(rows[0]) : null;
}

function rawSettingsMap(rows: Row[]): Record<string, unknown> {
  const map: Record<string, unknown> = {};
  for (const row of rows) map[String(row.key)] = json(row.value, {});
  return map;
}

export function mergeSettings(raw: unknown): SettingsData {
  const value = (raw ?? {}) as Partial<SettingsData>;
  return {
    general: { ...seedSettings.general, ...(value.general ?? {}) },
    catalogue: { ...seedSettings.catalogue, ...(value.catalogue ?? {}) },
    whatsapp: { ...seedSettings.whatsapp, ...(value.whatsapp ?? {}) },
  };
}

export function mergeCompany(raw: unknown): CompanyData {
  return { ...seedCompany, ...((raw ?? {}) as Partial<CompanyData>) };
}

async function getSettingValue(key: string): Promise<unknown> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`SELECT value FROM settings WHERE key = ${key} LIMIT 1`) as Row[];
  return rows[0] ? json(rows[0].value, null) : null;
}

export async function getSettingsData(): Promise<SettingsData> {
  return mergeSettings(await getSettingValue("site"));
}

export async function getCompanyData(): Promise<CompanyData> {
  return mergeCompany(await getSettingValue("company"));
}

export interface DashboardData {
  counts: {
    totalProducts: number;
    activeProducts: number;
    totalCategories: number;
    activeCategories: number;
    withoutPrices: number;
    newEnquiries: number;
    pendingQuotations: number;
    totalEnquiries: number;
  };
  recentEnquiries: Enquiry[];
  recentProducts: Product[];
  categoryBreakdown: { id: string; name: string; count: number; activeCount: number }[];
}

export async function getDashboardData(): Promise<DashboardData> {
  await ensureDatabase();
  const sql = getSql();
  const [countRows, enquiryRows, productRows, breakdownRows] = await Promise.all([
    sql`
      SELECT
        (SELECT COUNT(*)::int FROM products) AS total_products,
        (SELECT COUNT(*)::int FROM products WHERE status = 'published') AS active_products,
        (SELECT COUNT(*)::int FROM categories) AS total_categories,
        (SELECT COUNT(*)::int FROM categories WHERE status = 'active') AS active_categories,
        (SELECT COUNT(*)::int FROM products WHERE price_type = 'request' OR price IS NULL) AS without_prices,
        (SELECT COUNT(*)::int FROM enquiries WHERE status = 'New') AS new_enquiries,
        (SELECT COUNT(*)::int FROM enquiries WHERE status = 'Quoted') AS pending_quotations,
        (SELECT COUNT(*)::int FROM enquiries) AS total_enquiries
    `,
    sql`SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 6`,
    sql`SELECT * FROM products ORDER BY created_at DESC LIMIT 5`,
    sql`
      SELECT c.id, c.name,
        COUNT(p.id)::int AS count,
        COUNT(p.id) FILTER (WHERE p.status = 'published')::int AS active_count
      FROM categories c LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id ORDER BY c.display_order ASC, c.name ASC
    `,
  ]);

  const c = (countRows as Row[])[0] ?? {};
  return {
    counts: {
      totalProducts: Number(c.total_products ?? 0),
      activeProducts: Number(c.active_products ?? 0),
      totalCategories: Number(c.total_categories ?? 0),
      activeCategories: Number(c.active_categories ?? 0),
      withoutPrices: Number(c.without_prices ?? 0),
      newEnquiries: Number(c.new_enquiries ?? 0),
      pendingQuotations: Number(c.pending_quotations ?? 0),
      totalEnquiries: Number(c.total_enquiries ?? 0),
    },
    recentEnquiries: (enquiryRows as Row[]).map(mapEnquiry),
    recentProducts: (productRows as Row[]).map(mapProduct),
    categoryBreakdown: (breakdownRows as Row[]).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      count: Number(row.count ?? 0),
      activeCount: Number(row.active_count ?? 0),
    })),
  };
}

export interface ShellData {
  admin: AdminUser;
  newEnquiries: number;
  lowStock: number;
  draftProducts: number;
  notifications: { id: string; title: string; text: string; href: string; tone: "new" | "warning" | "info" }[];
  websiteName: string;
  companyName: string;
  logo: string;
}

export async function getShellData(adminId: string): Promise<ShellData | null> {
  await ensureDatabase();
  const sql = getSql();
  const [adminRows, countRows, newRows, lowRows, draftRows, settingRows] = await Promise.all([
    sql`SELECT id, name, email, avatar, created_at FROM admin_users WHERE id = ${adminId} LIMIT 1`,
    sql`
      SELECT
        (SELECT COUNT(*)::int FROM enquiries WHERE status = 'New') AS new_enquiries,
        (SELECT COUNT(*)::int FROM products WHERE availability = 'low_stock') AS low_stock,
        (SELECT COUNT(*)::int FROM products WHERE status = 'draft') AS draft_products
    `,
    sql`SELECT id, ref, customer_name, created_at FROM enquiries WHERE status = 'New' ORDER BY created_at DESC LIMIT 4`,
    sql`SELECT id, name FROM products WHERE availability = 'low_stock' ORDER BY updated_at DESC LIMIT 2`,
    sql`SELECT id, name FROM products WHERE status = 'draft' ORDER BY updated_at DESC LIMIT 2`,
    sql`SELECT key, value FROM settings WHERE key IN ('site', 'company')`,
  ]);

  const adminRow = (adminRows as Row[])[0];
  if (!adminRow) return null;
  const c = (countRows as Row[])[0] ?? {};
  const settings = rawSettingsMap(settingRows as Row[]);
  const site = mergeSettings(settings.site);
  const company = mergeCompany(settings.company);

  const notifications: ShellData["notifications"] = [
    ...(newRows as Row[]).map((row) => ({
      id: `enq-${row.id}`,
      title: `New enquiry · ${String(row.ref)}`,
      text: `${String(row.customer_name)} sent a quotation request.`,
      href: `/admin/enquiries/${String(row.id)}`,
      tone: "new" as const,
    })),
    ...(lowRows as Row[]).map((row) => ({
      id: `low-${row.id}`,
      title: "Low stock product",
      text: `${String(row.name)} is marked as low stock.`,
      href: `/admin/products/${String(row.id)}`,
      tone: "warning" as const,
    })),
    ...(draftRows as Row[]).map((row) => ({
      id: `draft-${row.id}`,
      title: "Draft product",
      text: `${String(row.name)} is not published yet.`,
      href: `/admin/products/${String(row.id)}/edit`,
      tone: "info" as const,
    })),
  ];

  return {
    admin: mapAdminRow(adminRow),
    newEnquiries: Number(c.new_enquiries ?? 0),
    lowStock: Number(c.low_stock ?? 0),
    draftProducts: Number(c.draft_products ?? 0),
    notifications,
    websiteName: site.general.websiteName,
    companyName: company.name,
    logo: site.general.logo || "",
  };
}

export async function getMediaWithUsage(): Promise<MediaWithUsage[]> {
  await ensureDatabase();
  const sql = getSql();
  const [mediaRows, productRows, categoryRows, settingRows, adminRows] = await Promise.all([
    sql`SELECT * FROM media ORDER BY created_at DESC`,
    sql`SELECT id, name, image, gallery FROM products`,
    sql`SELECT id, name, image FROM categories`,
    sql`SELECT key, value FROM settings WHERE key = 'site'`,
    sql`SELECT id, name, avatar FROM admin_users`,
  ]);

  const usage = new Map<string, string[]>();
  const addUsage = (url: string, label: string) => {
    if (!url) return;
    const list = usage.get(url) ?? [];
    if (!list.includes(label)) list.push(label);
    usage.set(url, list);
  };

  for (const row of productRows as Row[]) {
    addUsage(String(row.image ?? ""), `Product: ${String(row.name)}`);
    for (const url of json<string[]>(row.gallery, [])) addUsage(url, `Product: ${String(row.name)}`);
  }
  for (const row of categoryRows as Row[]) addUsage(String(row.image ?? ""), `Category: ${String(row.name)}`);
  const settings = rawSettingsMap(settingRows as Row[]);
  const site = mergeSettings(settings.site);
  addUsage(site.general.logo, "Website logo");
  addUsage(site.general.favicon, "Browser favicon");
  for (const row of adminRows as Row[]) addUsage(String(row.avatar ?? ""), "Admin profile image");

  return (mediaRows as Row[]).map((row) => {
    const item = mapMedia(row);
    const usedIn = usage.get(item.url) ?? [];
    return { ...item, used: usedIn.length > 0, usedIn };
  });
}

export async function getAdminById(id: string): Promise<AdminUser | null> {
  await ensureDatabase();
  const sql = getSql();
  const rows = (await sql`SELECT id, name, email, avatar, created_at FROM admin_users WHERE id = ${id} LIMIT 1`) as Row[];
  return rows[0] ? mapAdminRow(rows[0]) : null;
}
