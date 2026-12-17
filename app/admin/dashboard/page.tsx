import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { EnquiryStatusBadge, PricingBadge } from "@/components/Badges";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { getDashboardData } from "@/lib/data";
import { formatDate, formatShortDate, totalQuantity, truncate } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard Overview" };
export const dynamic = "force-dynamic";

const WEBSITE_URL = "/";

export default async function DashboardPage() {
  const data = await getDashboardData();
  const { counts } = data;
  const categoryMap = new Map(data.categoryBreakdown.map((category) => [category.id, category.name]));
  const maxCategoryCount = Math.max(1, ...data.categoryBreakdown.map((category) => category.count));
  const activeShare = counts.totalProducts > 0 ? Math.round((counts.activeProducts / counts.totalProducts) * 100) : 0;

  const kpis = [
    {
      label: "Total Products",
      value: counts.totalProducts,
      meta: `${activeShare}% of catalogue is live`,
      icon: "inventory_2",
      tone: "navy",
      href: "/admin/products",
    },
    {
      label: "Active Products",
      value: counts.activeProducts,
      meta: `${counts.totalProducts - counts.activeProducts} draft${counts.totalProducts - counts.activeProducts === 1 ? "" : "s"} awaiting review`,
      icon: "check_circle",
      tone: "green",
      href: "/admin/products?status=published",
    },
    {
      label: "Total Categories",
      value: counts.totalCategories,
      meta: `${counts.activeCategories} active categor${counts.activeCategories === 1 ? "y" : "ies"}`,
      icon: "category",
      tone: "teal",
      href: "/admin/categories",
    },
    {
      label: "Products Without Prices",
      value: counts.withoutPrices,
      meta: "Set to Request Price",
      icon: "price_change",
      tone: "amber",
      href: "/admin/products?pricing=request",
    },
    {
      label: "New Enquiries",
      value: counts.newEnquiries,
      meta: "Awaiting first contact",
      icon: "request_quote",
      tone: "red",
      href: "/admin/enquiries?status=New",
    },
    {
      label: "Pending Quotations",
      value: counts.pendingQuotations,
      meta: "Quoted, awaiting customer decision",
      icon: "hourglass_top",
      tone: "blue",
      href: "/admin/enquiries?status=Quoted",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard Overview"
        subtitle="Welcome back. Here is what is happening across the catalogue, website and customer enquiries."
        actions={
          <>
            <a href={WEBSITE_URL} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
              <Icon name="open_in_new" />
              View Website
            </a>
            <Link href="/admin/products/new" className="btn btn-primary">
              <Icon name="add" />
              Add New Product
            </Link>
          </>
        }
      />

      <section className="kpi-grid" aria-label="Catalogue and enquiry summary">
        {kpis.map((kpi) => (
          <Link key={kpi.label} href={kpi.href} className="kpi-card">
            <div className="kpi-top">
              <span className={`kpi-icon ${kpi.tone}`}>
                <Icon name={kpi.icon} />
              </span>
              <Icon name="arrow_outward" className="kpi-arrow" />
            </div>
            <span className="kpi-label">{kpi.label}</span>
            <span className="kpi-value">{kpi.value}</span>
            <span className="kpi-meta">{kpi.meta}</span>
          </Link>
        ))}
      </section>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Recent Enquiries</h2>
              <p className="card-sub">Latest customer requests recorded from WhatsApp and phone conversations.</p>
            </div>
            <Link href="/admin/enquiries" className="btn btn-ghost btn-sm">
              View all
              <Icon name="arrow_forward" />
            </Link>
          </div>
          {data.recentEnquiries.length === 0 ? (
            <EmptyState
              icon="request_quote"
              title="No enquiries recorded yet"
              text="When a customer sends a WhatsApp quotation request, record it here so the team can track follow-up."
              action={<Link href="/admin/enquiries" className="btn btn-primary btn-sm"><Icon name="add" />Record Enquiry</Link>}
            />
          ) : (
            <div className="table-wrap">
              <table className="table table-wide" style={{ minWidth: 820 }}>
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th>Phone Number</th>
                    <th>Product of Interest</th>
                    <th>Qty</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentEnquiries.map((enquiry) => (
                    <tr key={enquiry.id}>
                      <td>
                        <Link href={`/admin/enquiries/${enquiry.id}`} className="cell-title">{enquiry.customerName}</Link>
                        <span className="cell-sub mono">{enquiry.ref}</span>
                      </td>
                      <td className="mono nowrap">{enquiry.phone}</td>
                      <td>
                        {enquiry.products[0] ? (
                          <>
                            <span style={{ display: "block", fontWeight: 500 }}>{truncate(enquiry.products[0].name, 34)}</span>
                            {enquiry.products.length > 1 ? <span className="cell-sub">+{enquiry.products.length - 1} more product{enquiry.products.length - 1 === 1 ? "" : "s"}</span> : null}
                          </>
                        ) : (
                          <span className="subtle">—</span>
                        )}
                      </td>
                      <td className="tabular strong">{totalQuantity(enquiry.products)}</td>
                      <td className="nowrap subtle">{formatShortDate(enquiry.createdAt)}</td>
                      <td><EnquiryStatusBadge status={enquiry.status} /></td>
                      <td className="text-right">
                        <Link href={`/admin/enquiries/${enquiry.id}`} className="btn btn-outline btn-sm">
                          View
                          <Icon name="chevron_right" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="dash-side">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Quick Actions</h2>
                <p className="card-sub">Common tasks, one click away.</p>
              </div>
            </div>
            <div className="card-body">
              <div className="quick-actions">
                <Link href="/admin/products/new" className="quick-action">
                  <span className="qa-icon red"><Icon name="add_box" /></span>
                  Add New Product
                  <Icon name="chevron_right" className="qa-arrow" />
                </Link>
                <Link href="/admin/categories/new" className="quick-action">
                  <span className="qa-icon blue"><Icon name="create_new_folder" /></span>
                  Create Category
                  <Icon name="chevron_right" className="qa-arrow" />
                </Link>
                <Link href="/admin/company" className="quick-action">
                  <span className="qa-icon"><Icon name="business" /></span>
                  Update Company Information
                  <Icon name="chevron_right" className="qa-arrow" />
                </Link>
                <a href={WEBSITE_URL} target="_blank" rel="noopener noreferrer" className="quick-action">
                  <span className="qa-icon green"><Icon name="public" /></span>
                  View Website
                  <Icon name="open_in_new" className="qa-arrow" />
                </a>
                <Link href="/admin/enquiries" className="quick-action">
                  <span className="qa-icon blue"><Icon name="request_quote" /></span>
                  View Enquiries
                  <Icon name="chevron_right" className="qa-arrow" />
                </Link>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Catalogue Overview</h2>
                <p className="card-sub">Published and draft products by category.</p>
              </div>
              <span className="badge badge-outline">{counts.totalProducts} products</span>
            </div>
            <div className="card-body">
              {data.categoryBreakdown.length === 0 ? (
                <EmptyState icon="donut_small" title="No categories yet" text="Add a category to start organising your catalogue." />
              ) : (
                <div className="chart-list">
                  {data.categoryBreakdown.map((category, index) => (
                    <div className="chart-row" key={category.id}>
                      <span className="chart-label" title={category.name}>{category.name}</span>
                      <span className="chart-count">{category.count}</span>
                      <div className="chart-bar">
                        <div className={`chart-fill c${index % 7}`} style={{ width: `${Math.max(3, Math.round((category.count / maxCategoryCount) * 100))}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="divider mt-16" />
              <div className="flex items-center justify-between gap-8 small subtle mt-12">
                <span>Last updated {formatDate(new Date().toISOString())}</span>
                <Link href="/admin/categories" className="link">Manage categories</Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Recently Added Products</h2>
              <p className="card-sub">The newest items in your catalogue.</p>
            </div>
            <Link href="/admin/products" className="btn btn-ghost btn-sm">
              View all products
              <Icon name="arrow_forward" />
            </Link>
          </div>
          {data.recentProducts.length === 0 ? (
            <EmptyState
              icon="inventory_2"
              title="Your catalogue is empty"
              text="Add your first product to start building the C.A CHRIST catalogue."
              action={<Link href="/admin/products/new" className="btn btn-primary btn-sm"><Icon name="add" />Add New Product</Link>}
            />
          ) : (
            <div className="table-wrap">
              <table className="table table-medium">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price Status</th>
                    <th>Date Added</th>
                    <th className="text-right">Edit</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="cell-main">
                          <span className="thumb">
                            {product.image ? <img src={product.image} alt="" /> : <Icon name="inventory_2" />}
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <Link href={`/admin/products/${product.id}`} className="cell-title">{product.name}</Link>
                            <span className="cell-sub mono">{product.sku}</span>
                          </span>
                        </div>
                      </td>
                      <td className="subtle">{categoryMap.get(product.categoryId) ?? "Uncategorised"}</td>
                      <td><PricingBadge type={product.priceType} /></td>
                      <td className="nowrap subtle">{formatShortDate(product.createdAt)}</td>
                      <td className="text-right">
                        <Link href={`/admin/products/${product.id}/edit`} className="btn btn-outline btn-sm">
                          <Icon name="edit" />
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </>
  );
}
