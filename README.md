# C.A CHRIST NIG. LIMITED — Admin Portal

Internal business management dashboard for **C.A CHRIST NIG. LIMITED**, built with:

- **Next.js 15 (App Router, TypeScript, React 19)** — all admin screens in one app
- **Neon Postgres** (`@neondatabase/serverless`) — products, categories, enquiries, media metadata, settings and admin users
- **S3-compatible object storage** (`@aws-sdk/client-s3`) — product, category, banner and branding image uploads (works with AWS S3, Cloudflare R2, MinIO, etc.)
- **Signed-cookie admin auth** — single administrator account seeded from environment variables; no third-party auth service required

The public marketing website is served by Next.js from `app/(site)/` at `/`, and **View Website** / **Preview Website** buttons in the admin open it there.

## Screens included

| Area | Routes |
| --- | --- |
| Sign in | `/login` |
| Dashboard overview | `/dashboard` |
| Product listing | `/products` |
| Add / Edit product | `/products/new`, `/products/[id]/edit` |
| Product details / preview | `/products/[id]` |
| Category management | `/categories`, `/categories/new`, `/categories/[id]/edit` |
| Quotations & enquiries | `/enquiries`, `/enquiries/[id]` |
| Media library | `/media` |
| Company information | `/company` |
| Settings | `/settings` |

Everything is persisted in Neon; image uploads go to S3 and are tracked in the Media Library. There is no local-state mock data path.

## 1. Configure environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```dotenv
# Neon Postgres pooled connection string
DATABASE_URL=postgresql://user:password@ep-xxxx-pooler.region.aws.neon.tech/neondatabase?sslmode=require

# S3-compatible bucket
S3_BUCKET=your-bucket
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_ENDPOINT=                              # blank for AWS S3
S3_PUBLIC_BASE_URL=https://media.example.com
S3_FORCE_PATH_STYLE=false

# Admin session signing secret (generate: openssl rand -base64 32)
AUTH_SECRET=...

# Used only when the admin_users table is first seeded
ADMIN_EMAIL=admin@cachrist.ng
ADMIN_PASSWORD=choose-a-strong-password
```

Notes:

- **Neon**: use the pooled connection string from the Neon dashboard. On the first database-backed request the app creates its tables (`categories`, `products`, `enquiries`, `media`, `settings`, `admin_users`) and seeds the seven supply categories, 20 realistic products and six example enquiries.
- **S3 / R2 / MinIO**: the bucket (or a CDN/custom domain in front of it) must allow public reads for the returned URLs. `S3_PUBLIC_BASE_URL` is the public URL prefix for uploaded objects. For Cloudflare R2, set `S3_ENDPOINT` and a public `S3_PUBLIC_BASE_URL` (R2's S3 API endpoint is not publicly readable). For MinIO set `S3_FORCE_PATH_STYLE=true`.
- Uploads are done server-side, so the bucket needs no browser CORS rule. Allowed formats: JPG, PNG, WebP, AVIF, GIF; the browser resizes images and converts them to WebP before upload.
- **First admin account**: `ADMIN_EMAIL` / `ADMIN_PASSWORD` are only applied when `admin_users` is empty. In production `ADMIN_PASSWORD` is required for that first seed; in development it falls back to `admin@cachrist.ng` / `ChangeMe123!`. Change the password after first sign-in under **Settings → Admin Account**. Changing `ADMIN_PASSWORD` later does not overwrite the database account.
- `AUTH_SECRET` is required in production; rotate it to invalidate all sessions.

## 2. Run

```bash
npm install
npm run dev        # http://localhost:3000
```

Production:

```bash
npm run build
npm run start
```

Other scripts: `npm run typecheck` (`tsc --noEmit`).

## 3. How the main flows work

- **Products** — searchable/filterable/sortable/paginated table with bulk activate/deactivate, duplicate, delete confirmation and status/pricing badges. The shared add/edit form supports auto slug, S3 main + gallery uploads (reorder/remove), Fixed Price vs Request Price (price fields hidden for Request Price), NGN/USD, previous price, a rich text editor for the full description (server-side HTML whitelist), repeatable specification rows with rope and safety-gear presets, featured/homepage toggles, availability and publish status. **Save as Draft** and **Publish Product** set the final status; fixed-price products need a price before publishing.
- **Categories** — table with image, slug, description, product counts, display order, up/down reordering, activate/deactivate and delete. Categories that still contain products cannot be deleted; move or delete their products first.
- **Quotations & Enquiries** — manual tracking designed around WhatsApp-originated enquiries; WhatsApp conversations are **not** synced automatically. Record an enquiry (customer, phone, email, date/time, products, quantities, requirements), then manage status (`New → Contacted → Quoted → Completed / Cancelled`), internal notes, quotations and a full follow-up history. **Open WhatsApp** launches a chat with the customer from the admin's WhatsApp.
- **Media Library** — grid with type tabs, search, dimensions, file size, In Use / Unused badges, preview/details modal, and guarded delete. Uploaded images are added immediately and are unused until referenced. Only unused images can be deleted, and deleting one also removes the object from S3.
- **Company Information** — registered company name, corporate/branch offices, phone numbers, email and WhatsApp line, prepopulated for C.A CHRIST NIG. LIMITED.
- **Settings** — General (name, logo, favicon, currency, time zone), Catalogue (products per page, show/hide prices, default sort, enquiries toggle, featured limit), WhatsApp (number and default product/quotation/order messages) and Admin Account (name, email, avatar, password change with current-password verification).
- **Global** — sticky top bar with breadcrumb, product search (Enter jumps to `/products?search=…`), notification menu (new enquiries, low stock, drafts), profile menu, View Website; sidebar highlights the active section and becomes a mobile drawer below 1024px. `/dashboard` KPI cards deep-link to filtered product/enquiry views.

## 4. Public website note

The public marketing website is rendered by Next.js under `app/(site)/` at `/`, `/about`, `/products`, `/products/[slug]` and `/contact`. Its content lives in the site pages and `lib/seed.ts`; images live in `public/images/site/`. Website content is not edited through the admin.

## 5. Project layout

```
app/
  admin/              authenticated screens (dashboard, products, categories, enquiries, media, company, settings)
  (site)/             public marketing pages
  api/upload/route.ts authenticated image upload → S3 + media row
  login/              sign-in page
  globals.css         design system and responsive styles
components/           shell, tables, forms, editors, modals, toasts
lib/
  actions/            server actions (all mutations require an admin session)
  db.ts               Neon client, schema bootstrap, seed
  data.ts             queries and row mapping
  auth.ts             signed-cookie sessions and guards
  s3.ts               S3 upload/delete helpers
  seed.ts             initial catalogue, company and settings data
  format.ts, types.ts, client.ts
middleware.ts         edge redirect for unauthenticated admin requests
public/images/site/   local site images used by the public website and seed data
```

## 6. Verification status

Verified in this environment:

- `npx tsc --noEmit` — passes
- `npm run build` — passes (production build)
- Runtime smoke test on the built server: `/login` renders, `/admin/dashboard` without a session redirects to `/login`, `/api/upload` without a session returns `401`

Not yet exercised here because no Neon or S3 credentials were supplied: first-run schema/seed execution, sign-in against the seeded admin, CRUD writes, image uploads to a real bucket, and deletion from S3. Add credentials to `.env.local` and walk through sign-in → add a product with an image → publish → record an enquiry to verify those flows.
