"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { saveCatalogueSettings, saveGeneralSettings, saveWhatsAppSettings, updateAdminAccount } from "@/lib/actions/settings";
import { errorMessage, toast, uploadImage } from "@/lib/client";
import type { ActionResult, AdminUser, CatalogueSettings, GeneralSettings, SettingsData, WhatsAppSettings } from "@/lib/types";

type TabKey = "general" | "catalogue" | "whatsapp" | "admin";

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "general", label: "General Settings", icon: "tune" },
  { key: "catalogue", label: "Catalogue Settings", icon: "inventory_2" },
  { key: "whatsapp", label: "WhatsApp Settings", icon: "chat" },
  { key: "admin", label: "Admin Account", icon: "manage_accounts" },
];

export function SettingsForm({ settings, admin }: { settings: SettingsData; admin: AdminUser }) {
  const router = useRouter();
  const [active, setActive] = useState<TabKey>("general");
  const [general, setGeneral] = useState<GeneralSettings>({ ...settings.general });
  const [catalogue, setCatalogue] = useState<CatalogueSettings>({ ...settings.catalogue });
  const [whatsapp, setWhatsapp] = useState<WhatsAppSettings>({ ...settings.whatsapp });
  const [account, setAccount] = useState({ name: admin.name, email: admin.email, avatar: admin.avatar });
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState<TabKey | "password" | null>(null);
  const [upload, setUpload] = useState<{ kind: "logo" | "favicon" | "avatar"; label: string } | null>(null);

  function patchGeneral<K extends keyof GeneralSettings>(key: K, value: GeneralSettings[K]) {
    setGeneral((prev) => ({ ...prev, [key]: value }));
  }

  function patchCatalogue<K extends keyof CatalogueSettings>(key: K, value: CatalogueSettings[K]) {
    setCatalogue((prev) => ({ ...prev, [key]: value }));
  }

  function patchWhatsapp<K extends keyof WhatsAppSettings>(key: K, value: WhatsAppSettings[K]) {
    setWhatsapp((prev) => ({ ...prev, [key]: value }));
  }

  async function runSave(kind: TabKey | "password", action: () => Promise<ActionResult>, successMessage: string) {
    if (saving || upload) return;
    setSaving(kind);
    try {
      const result = await action();
      if (!result.ok) {
        toast(result.error ?? "Could not save settings.", "error");
        return;
      }
      toast(successMessage);
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setSaving(null);
    }
  }

  function saveGeneral(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runSave("general", () => saveGeneralSettings(general), "General settings saved.");
  }

  function saveCatalogue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runSave("catalogue", () => saveCatalogueSettings(catalogue), "Catalogue settings saved.");
  }

  function saveWhatsApp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runSave("whatsapp", () => saveWhatsAppSettings(whatsapp), "WhatsApp settings saved.");
  }

  function saveAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!account.name.trim()) {
      toast("Admin name is required.", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email.trim())) {
      toast("Enter a valid email address.", "error");
      return;
    }
    const wantsPasswordChange = Boolean(passwords.current || passwords.next || passwords.confirm);
    if (wantsPasswordChange) {
      if (!passwords.current || !passwords.next || !passwords.confirm) {
        toast("Complete all three password fields to change your password.", "error");
        return;
      }
      if (passwords.next.length < 8) {
        toast("New password must be at least 8 characters long.", "error");
        return;
      }
      if (passwords.next !== passwords.confirm) {
        toast("New password and confirmation do not match.", "error");
        return;
      }
    }
    void runSave(
      wantsPasswordChange ? "password" : "admin",
      async () => {
        const result = await updateAdminAccount({
          name: account.name.trim(),
          email: account.email.trim(),
          avatar: account.avatar,
          currentPassword: wantsPasswordChange ? passwords.current : undefined,
          newPassword: wantsPasswordChange ? passwords.next : undefined,
        });
        if (result.ok) setPasswords({ current: "", next: "", confirm: "" });
        return result;
      },
      wantsPasswordChange ? "Admin account and password updated." : "Admin account updated.",
    );
  }

  async function handleUpload(kind: "logo" | "favicon" | "avatar", file: File | undefined) {
    if (!file) return;
    setUpload({ kind, label: "Optimising image…" });
    try {
      const maxDimension = kind === "favicon" ? 256 : kind === "avatar" ? 500 : 800;
      const item = await uploadImage(file, "branding", {
        maxDimension,
        onProgress: (label) => setUpload({ kind, label }),
      });
      if (kind === "logo") setGeneral((prev) => ({ ...prev, logo: item.url }));
      else if (kind === "favicon") setGeneral((prev) => ({ ...prev, favicon: item.url }));
      else setAccount((prev) => ({ ...prev, avatar: item.url }));
      toast(`${kind === "logo" ? "Website logo" : kind === "favicon" ? "Favicon" : "Profile image"} uploaded. Save the section to apply it.`);
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setUpload(null);
    }
  }

  const saveRow = (kind: TabKey | "password", label: string) => (
    <div className="card-foot" style={{ margin: "20px -18px -18px", borderRadius: "0 0 var(--radius) var(--radius)" }}>
      <span className="small subtle">Changes take effect across the admin portal immediately after saving.</span>
      <button type="submit" className="btn btn-primary" disabled={saving !== null || upload !== null}>
        {saving === kind || (kind === "admin" && saving === "password") ? <span className="spinner" /> : <Icon name="save" />}
        {saving === kind || (kind === "admin" && saving === "password") ? "Saving…" : label}
      </button>
    </div>
  );

  return (
    <>
      {saving ? <div className="saving-bar" aria-hidden="true" /> : null}
      <PageHeader
        eyebrow="Administration"
        title="Settings"
        subtitle="Control website-wide defaults, catalogue behaviour, WhatsApp messages and your administrator account."
      />

      <section className="card">
        <div className="tabs" role="tablist" aria-label="Settings sections">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active === tab.key}
              className={`tab ${active === tab.key ? "active" : ""}`}
              onClick={() => setActive(tab.key)}
            >
              <Icon name={tab.icon} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* General settings */}
        {active === "general" ? (
          <form onSubmit={saveGeneral}>
            <div className="card-body" style={{ maxWidth: 880 }}>
              <div className="section-heading mb-20">
                <span className="section-number"><Icon name="tune" style={{ fontSize: 16 }} /></span>
                <div>
                  <h2 className="card-title">General Settings</h2>
                  <p className="card-sub">Brand identity and regional defaults for the website and catalogue.</p>
                </div>
              </div>

              <input id="settings-logo-input" type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void handleUpload("logo", file); }} />
              <input id="settings-favicon-input" type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void handleUpload("favicon", file); }} />

              <div className="form-grid">
                <label className="field">
                  <span className="field-label">Company Name <span className="required">*</span></span>
                  <input className="input" type="text" value={general.companyName} onChange={(event) => patchGeneral("companyName", event.target.value)} maxLength={160} required />
                </label>
                <label className="field">
                  <span className="field-label">Website Name <span className="required">*</span></span>
                  <input className="input" type="text" value={general.websiteName} onChange={(event) => patchGeneral("websiteName", event.target.value)} maxLength={200} required />
                  <span className="field-hint">Used as the site title in browser tabs and search results.</span>
                </label>

                <div className="field">
                  <span className="field-label">Website Logo</span>
                  <div className="upload-preview">
                    <div className="upload-image" style={{ width: 120, height: 84, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", padding: 8 }}>
                      {general.logo ? <img src={general.logo} alt="Website logo" style={{ objectFit: "contain" }} /> : <span style={{ color: "#94a3b8", fontSize: 12 }}>No logo</span>}
                    </div>
                    <div className="upload-image-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => document.getElementById("settings-logo-input")?.click()} disabled={upload !== null}>
                        {upload?.kind === "logo" ? <span className="spinner" /> : <Icon name="upload" />}
                        {upload?.kind === "logo" ? upload.label : general.logo ? "Replace Logo" : "Upload Logo"}
                      </button>
                      {general.logo ? (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => patchGeneral("logo", "")} disabled={upload !== null}>Remove</button>
                      ) : null}
                    </div>
                  </div>
                  <span className="field-hint">Shown in the admin sidebar. A transparent PNG or WebP works best. Automatically resized to 800px.</span>
                </div>

                <div className="field">
                  <span className="field-label">Favicon</span>
                  <div className="upload-preview">
                    <div className="upload-image" style={{ width: 84, height: 84, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", padding: 8 }}>
                      {general.favicon ? <img src={general.favicon} alt="Favicon" style={{ objectFit: "contain" }} /> : <Icon name="favicon" style={{ fontSize: 28, color: "#94a3b8" }} />}
                    </div>
                    <div className="upload-image-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => document.getElementById("settings-favicon-input")?.click()} disabled={upload !== null}>
                        {upload?.kind === "favicon" ? <span className="spinner" /> : <Icon name="upload" />}
                        {upload?.kind === "favicon" ? upload.label : general.favicon ? "Replace Favicon" : "Upload Favicon"}
                      </button>
                      {general.favicon ? (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => patchGeneral("favicon", "")} disabled={upload !== null}>Remove</button>
                      ) : null}
                    </div>
                  </div>
                  <span className="field-hint">Small square icon for browser tabs. Automatically resized to 256px.</span>
                </div>

                <label className="field">
                  <span className="field-label">Default Currency</span>
                  <select className="select" value={general.currency} onChange={(event) => patchGeneral("currency", event.target.value === "USD" ? "USD" : "NGN")}>
                    <option value="NGN">NGN — Nigerian Naira (₦)</option>
                    <option value="USD">USD — US Dollar ($)</option>
                  </select>
                  <span className="field-hint">Used as the default currency for new products and quotations.</span>
                </label>
                <label className="field">
                  <span className="field-label">Time Zone</span>
                  <select className="select" value={general.timezone} onChange={(event) => patchGeneral("timezone", event.target.value)}>
                    <option value="Africa/Lagos">Africa/Lagos (WAT, UTC+1)</option>
                    <option value="UTC">UTC</option>
                    <option value="Africa/Accra">Africa/Accra (GMT, UTC+0)</option>
                    <option value="Europe/London">Europe/London</option>
                  </select>
                  <span className="field-hint">Used for business hours and scheduled activity.</span>
                </label>
              </div>

              {upload ? (
                <div className="inline-note mt-16" role="status"><Icon name="cloud_upload" /><span>{upload.label} Please keep this page open.</span></div>
              ) : null}
            </div>
            {saveRow("general", "Save General Settings")}
          </form>
        ) : null}

        {/* Catalogue settings */}
        {active === "catalogue" ? (
          <form onSubmit={saveCatalogue}>
            <div className="card-body" style={{ maxWidth: 880 }}>
              <div className="section-heading mb-20">
                <span className="section-number"><Icon name="inventory_2" style={{ fontSize: 16 }} /></span>
                <div>
                  <h2 className="card-title">Catalogue Settings</h2>
                  <p className="card-sub">Defaults that control how products are listed, priced and featured on the public website.</p>
                </div>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span className="field-label">Products Per Page</span>
                  <input className="input mono" type="number" min={4} max={100} step={1} value={catalogue.perPage} onChange={(event) => patchCatalogue("perPage", Number(event.target.value))} />
                  <span className="field-hint">Number of products shown on each catalogue page. Also controls the admin product table. Between 4 and 100.</span>
                </label>
                <label className="field">
                  <span className="field-label">Featured Products Limit</span>
                  <input className="input mono" type="number" min={1} max={24} step={1} value={catalogue.featuredLimit} onChange={(event) => patchCatalogue("featuredLimit", Number(event.target.value))} />
                  <span className="field-hint">Maximum number of products that can be selected in the homepage Featured Products list. Between 1 and 24.</span>
                </label>
                <label className="field">
                  <span className="field-label">Default Product Sort Order</span>
                  <select className="select" value={catalogue.sortOrder} onChange={(event) => patchCatalogue("sortOrder", event.target.value as CatalogueSettings["sortOrder"])}>
                    <option value="newest">Newest first</option>
                    <option value="name_asc">Product name A–Z</option>
                    <option value="price_asc">Price low to high</option>
                    <option value="price_desc">Price high to low</option>
                    <option value="updated">Recently updated</option>
                  </select>
                  <span className="field-hint">Used as the initial sort order on the product management page and public catalogue.</span>
                </label>
                <div aria-hidden="true" />
              </div>

              <div className="divider mt-20 mb-12" />

              <div className="switch-row">
                <span className="switch-copy">
                  <strong>Show Prices on Website</strong>
                  <span>When switched off, fixed prices are hidden from customers on the public website. Request Price products are not affected. Administrators can still see prices in the dashboard.</span>
                </span>
                <label className="switch">
                  <input type="checkbox" checked={catalogue.showPrices} onChange={(event) => patchCatalogue("showPrices", event.target.checked)} aria-label="Show prices on website" />
                  <span className="track" />
                </label>
              </div>
              <div className="switch-row">
                <span className="switch-copy">
                  <strong>Enable Product Enquiries</strong>
                  <span>Allow customers to send product and quotation enquiries through WhatsApp buttons on the public website.</span>
                </span>
                <label className="switch">
                  <input type="checkbox" checked={catalogue.enableEnquiries} onChange={(event) => patchCatalogue("enableEnquiries", event.target.checked)} aria-label="Enable product enquiries" />
                  <span className="track" />
                </label>
              </div>

              {!catalogue.showPrices ? (
                <div className="notice notice-warn mt-16">
                  <Icon name="visibility_off" />
                  <span>Prices are currently hidden on the public website. Product and quotation pages will show “Request Price” instead of fixed prices.</span>
                </div>
              ) : null}
            </div>
            {saveRow("catalogue", "Save Catalogue Settings")}
          </form>
        ) : null}

        {/* WhatsApp settings */}
        {active === "whatsapp" ? (
          <form onSubmit={saveWhatsApp}>
            <div className="card-body" style={{ maxWidth: 880 }}>
              <div className="section-heading mb-20">
                <span className="section-number"><Icon name="chat" style={{ fontSize: 16 }} /></span>
                <div>
                  <h2 className="card-title">WhatsApp Settings</h2>
                  <p className="card-sub">The number and pre-filled messages used when customers click WhatsApp buttons on the public website.</p>
                </div>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span className="field-label">WhatsApp Phone Number <span className="required">*</span></span>
                  <input className="input mono" type="tel" value={whatsapp.number} onChange={(event) => patchWhatsapp("number", event.target.value)} placeholder="e.g. 08036694473" maxLength={40} required />
                  <span className="field-hint">Local numbers starting with 0 are converted to +234 when opening WhatsApp.</span>
                </label>
                <div className="field">
                  <span className="field-label">Saved Contact Number</span>
                  <div className="input" style={{ display: "flex", alignItems: "center", background: "#f8fafc", color: "var(--muted)" }}>
                    {general.companyName ? `${general.companyName} · ${settings.whatsapp.number}` : settings.whatsapp.number}
                  </div>
                  <span className="field-hint">Used across product cards, the floating WhatsApp button and quotation buttons.</span>
                </div>
              </div>

              <div className="divider mt-20 mb-16" />

              <div className="stack">
                <label className="field">
                  <span className="field-label">Default Product Enquiry Message</span>
                  <textarea className="textarea" value={whatsapp.productMessage} onChange={(event) => patchWhatsapp("productMessage", event.target.value)} maxLength={600} style={{ minHeight: 80 }} />
                  <span className="field-hint">{whatsapp.productMessage.length}/600 characters. Use <span className="mono">{"{product}"}</span> and <span className="mono">{"{sku}"}</span> as placeholders for the product name and reference.</span>
                </label>
                <label className="field">
                  <span className="field-label">Default Quotation Message</span>
                  <textarea className="textarea" value={whatsapp.quotationMessage} onChange={(event) => patchWhatsapp("quotationMessage", event.target.value)} maxLength={600} style={{ minHeight: 80 }} />
                  <span className="field-hint">{whatsapp.quotationMessage.length}/600 characters. Sent when a customer asks for a quotation from the quote list.</span>
                </label>
                <label className="field">
                  <span className="field-label">Default Order Message</span>
                  <textarea className="textarea" value={whatsapp.orderMessage} onChange={(event) => patchWhatsapp("orderMessage", event.target.value)} maxLength={600} style={{ minHeight: 80 }} />
                  <span className="field-hint">{whatsapp.orderMessage.length}/600 characters. Sent when a customer chooses “Order via WhatsApp”.</span>
                </label>
              </div>

              <div className="inline-note mt-16">
                <Icon name="info" />
                <span>WhatsApp messages open in the customer&apos;s WhatsApp app. Conversations are not automatically stored in this dashboard — record enquiries manually under <strong>Quotations &amp; Enquiries</strong>.</span>
              </div>
            </div>
            {saveRow("whatsapp", "Save WhatsApp Settings")}
          </form>
        ) : null}

        {/* Admin account */}
        {active === "admin" ? (
          <form onSubmit={saveAccount}>
            <input id="settings-avatar-input" type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void handleUpload("avatar", file); }} />
            <div className="card-body" style={{ maxWidth: 880 }}>
              <div className="section-heading mb-20">
                <span className="section-number"><Icon name="manage_accounts" style={{ fontSize: 16 }} /></span>
                <div>
                  <h2 className="card-title">Admin Account</h2>
                  <p className="card-sub">Your administrator profile, sign-in email and password.</p>
                </div>
              </div>

              <div className="upload-preview mb-20">
                <Avatar name={account.name} src={account.avatar} className="avatar-lg" />
                <div>
                  <div className="field-label">Profile Image</div>
                  <div className="flex items-center gap-8 flex-wrap mt-8">
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => document.getElementById("settings-avatar-input")?.click()} disabled={upload !== null}>
                      {upload?.kind === "avatar" ? <span className="spinner" /> : <Icon name="upload" />}
                      {upload?.kind === "avatar" ? upload.label : account.avatar ? "Replace Photo" : "Upload Photo"}
                    </button>
                    {account.avatar ? (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAccount((prev) => ({ ...prev, avatar: "" }))} disabled={upload !== null}>Remove Photo</button>
                    ) : null}
                  </div>
                  <span className="field-hint" style={{ display: "block", marginTop: 6 }}>Square images work best. Shown in the top bar and sidebar. Automatically resized to 500px.</span>
                </div>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span className="field-label">Admin Name <span className="required">*</span></span>
                  <input className="input" type="text" value={account.name} onChange={(event) => setAccount((prev) => ({ ...prev, name: event.target.value }))} maxLength={120} required />
                </label>
                <label className="field">
                  <span className="field-label">Email Address <span className="required">*</span></span>
                  <input className="input" type="email" value={account.email} onChange={(event) => setAccount((prev) => ({ ...prev, email: event.target.value }))} maxLength={160} required />
                  <span className="field-hint">Used to sign in to the admin portal.</span>
                </label>
              </div>

              <div className="divider mt-24 mb-16" />
              <h3 className="card-title mb-4">Change Password</h3>
              <p className="small subtle mb-16">Leave these fields blank if you do not want to change your password. A new password must be at least 8 characters.</p>

              <div className="form-grid-3">
                <label className="field">
                  <span className="field-label">Current Password</span>
                  <input className="input" type="password" autoComplete="current-password" value={passwords.current} onChange={(event) => setPasswords((prev) => ({ ...prev, current: event.target.value }))} placeholder="Enter current password" />
                </label>
                <label className="field">
                  <span className="field-label">New Password</span>
                  <input className="input" type="password" autoComplete="new-password" value={passwords.next} onChange={(event) => setPasswords((prev) => ({ ...prev, next: event.target.value }))} placeholder="At least 8 characters" />
                </label>
                <label className="field">
                  <span className="field-label">Confirm New Password</span>
                  <input className="input" type="password" autoComplete="new-password" value={passwords.confirm} onChange={(event) => setPasswords((prev) => ({ ...prev, confirm: event.target.value }))} placeholder="Repeat new password" />
                </label>
              </div>

              <div className="inline-note mt-16">
                <Icon name="shield" />
                <span>Your current password is required to set a new one. After changing it, use the new password the next time you sign in.</span>
              </div>
            </div>
            {saveRow("admin", "Save Admin Account")}
          </form>
        ) : null}
      </section>
    </>
  );
}
