"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/lib/actions/auth";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/Icon";
import { SiteLogo } from "@/components/site/SiteLogo";
import { ConfirmProvider } from "@/components/ConfirmProvider";
import { Toast } from "@/components/Toast";
import type { ShellData } from "@/lib/data";

export const WEBSITE_URL = "/";

const NAV_MAIN = [
  { label: "Dashboard", href: "/admin/dashboard", icon: "space_dashboard", match: "/admin/dashboard" },
  { label: "Products", href: "/admin/products", icon: "inventory_2", match: "/admin/products" },
  { label: "Categories", href: "/admin/categories", icon: "category", match: "/admin/categories" },
  { label: "Quotations & Enquiries", href: "/admin/enquiries", icon: "request_quote", match: "/admin/enquiries", badgeKey: "enquiries" as const },
  { label: "Media Library", href: "/admin/media", icon: "perm_media", match: "/admin/media" },
];

const NAV_ADMIN = [
  { label: "Company Information", href: "/admin/company", icon: "business", match: "/admin/company" },
  { label: "Settings", href: "/admin/settings", icon: "settings", match: "/admin/settings" },
];

const BASE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  products: "Products",
  categories: "Categories",
  enquiries: "Quotations & Enquiries",
  media: "Media Library",
  company: "Company Information",
  settings: "Settings",
};

function getBreadcrumb(pathname: string): { label: string; href?: string }[] {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return [{ label: "Dashboard" }];
  const base = parts[0];
  const baseLabel = BASE_LABELS[base] ?? "Dashboard";
  if (parts.length === 1) return [{ label: baseLabel }];
  const crumbs: { label: string; href?: string }[] = [{ label: baseLabel, href: `/${base}` }];
  const second = parts[1];

  if (base === "products") {
    if (second === "new") crumbs.push({ label: "Add New Product" });
    else if (parts[2] === "edit") crumbs.push({ label: "Edit Product" });
    else crumbs.push({ label: "Product Details" });
  } else if (base === "categories") {
    if (second === "new") crumbs.push({ label: "Add Category" });
    else crumbs.push({ label: "Edit Category" });
  } else if (base === "enquiries") {
    crumbs.push({ label: "Enquiry Details" });
  }
  return crumbs;
}

function isNavActive(match: string, pathname: string): boolean {
  return pathname === match || pathname.startsWith(`${match}/`);
}

function SidebarContent({
  pathname,
  shell,
  onNavigate,
  onClose,
}: {
  pathname: string;
  shell: ShellData;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  const newCount = shell.newEnquiries;
  return (
    <aside className={onClose ? "sidebar" : "sidebar desktop-sidebar"} aria-label="Admin navigation">
      <div className="sidebar-head">
        <Link href="/admin/dashboard" className="flex items-center gap-12" onClick={onNavigate} style={{ minWidth: 0 }}>
          <span className="brand-mark">
            {shell.logo ? <img src={shell.logo} alt="" /> : <SiteLogo className="w-full h-full" />}
          </span>
          <span className="brand-text">
            <strong>C.A CHRIST NIG.</strong>
            <span>Admin Portal</span>
          </span>
        </Link>
        {onClose ? (
          <button type="button" className="drawer-close" onClick={onClose} aria-label="Close navigation">
            <Icon name="close" />
          </button>
        ) : null}
      </div>

      <div className="side-scroll">
        <div className="nav-group-label">Overview</div>
        {NAV_MAIN.map((item) => {
          const active = isNavActive(item.match, pathname);
          return (
            <Link key={item.href} href={item.href} className={`nav-item ${active ? "active" : ""}`} onClick={onNavigate} aria-current={active ? "page" : undefined}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.badgeKey === "enquiries" && newCount > 0 ? <span className="nav-badge">{newCount}</span> : null}
            </Link>
          );
        })}

        <div className="nav-group-label">Administration</div>
        {NAV_ADMIN.map((item) => {
          const active = isNavActive(item.match, pathname);
          return (
            <Link key={item.href} href={item.href} className={`nav-item ${active ? "active" : ""}`} onClick={onNavigate} aria-current={active ? "page" : undefined}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="side-footer">
        <a href={WEBSITE_URL} target="_blank" rel="noopener noreferrer" className="side-foot-btn">
          <Icon name="open_in_new" />
          <span>View Website</span>
        </a>
        <form action={logoutAction}>
          <button type="submit" className="side-foot-btn danger">
            <Icon name="logout" />
            <span>Logout</span>
          </button>
        </form>
        <div className="side-user">
          <Avatar name={shell.admin.name} src={shell.admin.avatar} />
          <div className="side-user-info">
            <strong>{shell.admin.name}</strong>
            <span>{shell.admin.email}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function AdminShell({ shell, children }: { shell: ShellData; children: React.ReactNode }) {
  const pathname = usePathname() || "/admin/dashboard";
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"notifications" | "profile" | null>(null);
  const [search, setSearch] = useState("");
  const actionsRef = useRef<HTMLDivElement>(null);

  const crumbs = getBreadcrumb(pathname);

  useEffect(() => {
    setDrawerOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (actionsRef.current && !actionsRef.current.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = search.trim();
    router.push(q ? `/admin/products?search=${encodeURIComponent(q)}` : "/admin/products");
  }

  return (
    <Toast>
      <ConfirmProvider>
        <div className="app-shell">
          <SidebarContent pathname={pathname} shell={shell} />

          {drawerOpen ? (
            <>
              <div className="drawer-backdrop mobile-only" onClick={() => setDrawerOpen(false)} />
              <div className="mobile-drawer mobile-only">
                <SidebarContent pathname={pathname} shell={shell} onNavigate={() => setDrawerOpen(false)} onClose={() => setDrawerOpen(false)} />
              </div>
            </>
          ) : null}

          <div className="main">
            <header className="topbar">
              <div className="topbar-left">
                <button type="button" className="icon-btn mobile-only" onClick={() => setDrawerOpen(true)} aria-label="Open navigation menu">
                  <Icon name="menu" />
                </button>
                <nav className="breadcrumb" aria-label="Breadcrumb">
                  <span className="crumb-parent">Admin</span>
                  <Icon name="chevron_right" />
                  {crumbs.map((crumb, index) => {
                    const last = index === crumbs.length - 1;
                    return (
                      <span key={`${crumb.label}-${index}`} className="flex items-center gap-6" style={{ minWidth: 0 }}>
                        {crumb.href && !last ? (
                          <>
                            <Link href={crumb.href} className="crumb-parent">{crumb.label}</Link>
                            <Icon name="chevron_right" />
                          </>
                        ) : (
                          <strong aria-current={last ? "page" : undefined}>{crumb.label}</strong>
                        )}
                      </span>
                    );
                  })}
                </nav>
              </div>

              <form className="topbar-search" role="search" onSubmit={submitSearch}>
                <Icon name="search" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products, SKUs…"
                  aria-label="Search products globally"
                />
              </form>

              <div className="topbar-actions" ref={actionsRef}>
                <a href={WEBSITE_URL} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm" title="View public website">
                  <Icon name="open_in_new" />
                  <span className="view-website-label">View Website</span>
                </a>

                <div className="dropdown-wrap">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Notifications${shell.newEnquiries ? `, ${shell.newEnquiries} new enquiries` : ""}`}
                    aria-expanded={openMenu === "notifications"}
                    onClick={() => setOpenMenu(openMenu === "notifications" ? null : "notifications")}
                  >
                    <Icon name="notifications" />
                    {shell.notifications.length > 0 ? <span className="notif-dot" /> : null}
                  </button>
                  {openMenu === "notifications" ? (
                    <div className="dropdown wide">
                      <div className="dropdown-head">
                        <strong>Notifications</strong>
                        <Link href="/admin/enquiries" onClick={() => setOpenMenu(null)}>View enquiries</Link>
                      </div>
                      {shell.notifications.length === 0 ? (
                        <div className="empty" style={{ padding: "24px 12px" }}>
                          <div className="empty-title">You&apos;re all caught up</div>
                          <div className="empty-text">New enquiries, low stock and drafts will appear here.</div>
                        </div>
                      ) : (
                        shell.notifications.slice(0, 7).map((item) => (
                          <Link key={item.id} href={item.href} className="notif-item" onClick={() => setOpenMenu(null)}>
                            <span className={`notif-icon ${item.tone}`}>
                              <Icon name={item.tone === "new" ? "request_quote" : item.tone === "warning" ? "warning" : "edit_document"} />
                            </span>
                            <span style={{ minWidth: 0 }}>
                              <strong>{item.title}</strong>
                              <span>{item.text}</span>
                            </span>
                          </Link>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>

                <div className="dropdown-wrap">
                  <button
                    type="button"
                    className="avatar-btn"
                    aria-label="Open admin account menu"
                    aria-expanded={openMenu === "profile"}
                    onClick={() => setOpenMenu(openMenu === "profile" ? null : "profile")}
                  >
                    <Avatar name={shell.admin.name} src={shell.admin.avatar} />
                    <Icon name="expand_more" className="avatar-chevron" />
                  </button>
                  {openMenu === "profile" ? (
                    <div className="dropdown">
                      <div className="dropdown-head" style={{ display: "block" }}>
                        <strong>{shell.admin.name}</strong>
                        <div className="small subtle" style={{ marginTop: 2 }}>{shell.admin.email}</div>
                      </div>
                      <Link href="/admin/settings" className="dropdown-item" onClick={() => setOpenMenu(null)}>
                        <Icon name="manage_accounts" />
                        Account settings
                      </Link>
                      <Link href="/admin/company" className="dropdown-item" onClick={() => setOpenMenu(null)}>
                        <Icon name="business" />
                        Company information
                      </Link>
                      <div className="dropdown-divider" />
                      <form action={logoutAction}>
                        <button type="submit" className="dropdown-item danger">
                          <Icon name="logout" />
                          Logout
                        </button>
                      </form>
                    </div>
                  ) : null}
                </div>
              </div>
            </header>

            <main className="content">{children}</main>
          </div>
        </div>
      </ConfirmProvider>
    </Toast>
  );
}
