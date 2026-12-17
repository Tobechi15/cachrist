import { neon } from "@neondatabase/serverless";
import { hashPassword } from "@/lib/password";
import {
  DEFAULT_ADMIN,
  seedCategories,
  seedCompany,
  seedEnquiries,
  seedMedia,
  seedProducts,
  seedSettings,
} from "@/lib/seed";

type Sql = ReturnType<typeof neon>;

interface DbGlobal {
  __cachristSql?: Sql;
  __cachristInit?: Promise<void>;
}

const globalStore = globalThis as unknown as DbGlobal;

export function getSql(): Sql {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured. Add your Neon Postgres connection string to .env.local.");
  }
  if (!globalStore.__cachristSql) {
    globalStore.__cachristSql = neon(process.env.DATABASE_URL);
  }
  return globalStore.__cachristSql;
}

async function createSchema(sql: Sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL UNIQUE,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      short_description TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      price_type TEXT NOT NULL DEFAULT 'request',
      price NUMERIC(14,2),
      previous_price NUMERIC(14,2),
      currency TEXT NOT NULL DEFAULT 'NGN',
      availability TEXT NOT NULL DEFAULT 'in_stock',
      status TEXT NOT NULL DEFAULT 'draft',
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      show_on_homepage BOOLEAN NOT NULL DEFAULT FALSE,
      specs JSONB NOT NULL DEFAULT '[]'::jsonb,
      image TEXT NOT NULL DEFAULT '',
      gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`CREATE INDEX IF NOT EXISTS products_category_idx ON products(category_id)`;
  await sql`CREATE INDEX IF NOT EXISTS products_status_idx ON products(status)`;
  await sql`
    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      ref TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      products JSONB NOT NULL DEFAULT '[]'::jsonb,
      requirements TEXT NOT NULL DEFAULT '',
      notes JSONB NOT NULL DEFAULT '[]'::jsonb,
      follow_ups JSONB NOT NULL DEFAULT '[]'::jsonb,
      quotation JSONB,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      key TEXT,
      type TEXT NOT NULL DEFAULT 'other',
      size_label TEXT NOT NULL DEFAULT '',
      width INTEGER NOT NULL DEFAULT 0,
      height INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      avatar TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
}

async function seedDatabase(sql: Sql) {
  const adminRows = (await sql`SELECT COUNT(*)::int AS count FROM admin_users`) as { count: number }[];
  if ((adminRows[0]?.count ?? 0) === 0) {
    const email = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN.email).trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === "production" ? "" : DEFAULT_ADMIN.password);
    if (!password) {
      throw new Error("ADMIN_PASSWORD must be set in .env.local before the initial admin account can be created.");
    }
    await sql`
      INSERT INTO admin_users (id, name, email, password_hash, avatar)
      VALUES ('admin-1', ${DEFAULT_ADMIN.name}, ${email}, ${hashPassword(password)}, '')
      ON CONFLICT (id) DO NOTHING`;
  }

  const categoryRows = (await sql`SELECT COUNT(*)::int AS count FROM categories`) as { count: number }[];
  if ((categoryRows[0]?.count ?? 0) > 0) return;

  for (const c of seedCategories) {
    await sql`
      INSERT INTO categories (id, name, slug, description, image, display_order, status, created_at)
      VALUES (${c.id}, ${c.name}, ${c.slug}, ${c.description}, ${c.image}, ${c.displayOrder}, ${c.status}, ${c.createdAt})
      ON CONFLICT (id) DO NOTHING`;
  }

  for (const p of seedProducts) {
    await sql`
      INSERT INTO products (
        id, name, slug, sku, category_id, short_description, description, price_type, price, previous_price,
        currency, availability, status, featured, show_on_homepage, specs, image, gallery, created_at, updated_at
      ) VALUES (
        ${p.id}, ${p.name}, ${p.slug}, ${p.sku}, ${p.categoryId}, ${p.shortDescription}, ${p.description},
        ${p.priceType}, ${p.price}, ${p.previousPrice}, ${p.currency}, ${p.availability}, ${p.status},
        ${p.featured}, ${p.showOnHomepage}, ${JSON.stringify(p.specs)}::jsonb, ${p.image},
        ${JSON.stringify(p.gallery)}::jsonb, ${p.createdAt}, ${p.updatedAt}
      ) ON CONFLICT (id) DO NOTHING`;
  }

  for (const e of seedEnquiries) {
    await sql`
      INSERT INTO enquiries (
        id, ref, customer_name, phone, email, products, requirements, notes, follow_ups, quotation, status, created_at, updated_at
      ) VALUES (
        ${e.id}, ${e.ref}, ${e.customerName}, ${e.phone}, ${e.email}, ${JSON.stringify(e.products)}::jsonb,
        ${e.requirements}, ${JSON.stringify(e.notes)}::jsonb, ${JSON.stringify(e.followUps)}::jsonb,
        ${e.quotation ? JSON.stringify(e.quotation) : null}::jsonb, ${e.status}, ${e.createdAt}, ${e.updatedAt}
      ) ON CONFLICT (id) DO NOTHING`;
  }

  for (const m of seedMedia) {
    await sql`
      INSERT INTO media (id, name, url, key, type, size_label, width, height, created_at)
      VALUES (${m.id}, ${m.name}, ${m.url}, ${m.key}, ${m.type}, ${m.sizeLabel}, ${m.width}, ${m.height}, ${m.createdAt})
      ON CONFLICT (id) DO NOTHING`;
  }

  await sql`
    INSERT INTO settings (key, value) VALUES ('company', ${JSON.stringify(seedCompany)}::jsonb)
    ON CONFLICT (key) DO NOTHING`;
  await sql`
    INSERT INTO settings (key, value) VALUES ('site', ${JSON.stringify(seedSettings)}::jsonb)
    ON CONFLICT (key) DO NOTHING`;
}

async function repairLegacyImageUrls(sql: Sql) {
  // Earlier seeds stored external image links that are no longer reachable; point them at local files.
  await sql`
    UPDATE categories SET image = CASE id
      WHEN 'cat-rope' THEN '/images/site/rope.jpg'
      WHEN 'cat-safety' THEN '/images/site/wear.jpg'
      WHEN 'cat-oil' THEN '/images/site/oil.jpg'
      WHEN 'cat-marine-safety' THEN '/images/site/safety.jpg'
      WHEN 'cat-welding' THEN '/images/site/welding.jpg'
      WHEN 'cat-industrial' THEN '/images/site/industrial.jpg'
      WHEN 'cat-building' THEN '/images/site/building.jpg'
      ELSE '/images/site/rope.jpg'
    END
    WHERE image LIKE 'https://lh3.googleusercontent.com/%'`;
  await sql`
    UPDATE products SET image = CASE category_id
      WHEN 'cat-safety' THEN '/images/site/wear.jpg'
      WHEN 'cat-oil' THEN '/images/site/oil.jpg'
      WHEN 'cat-marine-safety' THEN '/images/site/safety.jpg'
      WHEN 'cat-welding' THEN '/images/site/welding.jpg'
      WHEN 'cat-industrial' THEN '/images/site/industrial.jpg'
      WHEN 'cat-building' THEN '/images/site/building.jpg'
      ELSE '/images/site/rope.jpg'
    END
    WHERE image LIKE 'https://lh3.googleusercontent.com/%'`;
  await sql`
    UPDATE media SET url = CASE id
      WHEN 'med-001' THEN '/images/site/hero.jpg'
      WHEN 'med-002' THEN '/images/site/rope.jpg'
      WHEN 'med-003' THEN '/images/site/wear.jpg'
      WHEN 'med-004' THEN '/images/site/oil.jpg'
      WHEN 'med-005' THEN '/images/site/safety.jpg'
      WHEN 'med-006' THEN '/images/site/welding.jpg'
      WHEN 'med-007' THEN '/images/site/industrial.jpg'
      WHEN 'med-008' THEN '/images/site/building.jpg'
      WHEN 'med-009' THEN '/images/site/about.jpg'
      ELSE '/images/site/rope.jpg'
    END
    WHERE url LIKE 'https://lh3.googleusercontent.com/%'`;
}

async function initialize() {
  const sql = getSql();
  await createSchema(sql);
  await seedDatabase(sql);
  await repairLegacyImageUrls(sql);
}

/** Creates tables and seed data on first use. Safe to call from every query. */
export function ensureDatabase(): Promise<void> {
  if (!globalStore.__cachristInit) {
    globalStore.__cachristInit = initialize().catch((error) => {
      globalStore.__cachristInit = undefined;
      throw error;
    });
  }
  return globalStore.__cachristInit;
}
