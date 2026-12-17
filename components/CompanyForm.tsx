"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { updateCompany } from "@/lib/actions/company";
import { errorMessage, toast } from "@/lib/client";
import { waLink } from "@/lib/format";
import type { CompanyData } from "@/lib/types";

export function CompanyForm({ company }: { company: CompanyData }) {
  const router = useRouter();
  const [draft, setDraft] = useState<CompanyData>(() => ({ ...company, phones: [...company.phones] }));
  const [saving, setSaving] = useState(false);

  function update<K extends keyof CompanyData>(key: K, value: CompanyData[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!draft.name.trim()) {
      toast("Company name is required.", "error");
      return;
    }
    const phones = draft.phones.map((phone) => phone.trim()).filter(Boolean);
    if (phones.length === 0) {
      toast("Add at least one phone number.", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      toast("Enter a valid company email address.", "error");
      return;
    }
    setSaving(true);
    try {
      const result = await updateCompany({
        ...draft,
        name: draft.name.trim(),
        email: draft.email.trim(),
        corporateOffice: draft.corporateOffice.trim(),
        branchOffice: draft.branchOffice.trim(),
        whatsapp: draft.whatsapp.trim(),
        phones,
      });
      if (!result.ok) {
        toast(result.error ?? "Could not save company information.", "error");
        setSaving(false);
        return;
      }
      toast("Company information saved.");
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {saving ? <div className="saving-bar" aria-hidden="true" /> : null}
      <PageHeader
        eyebrow="Administration"
        title="Company Information"
        subtitle="The registered company profile used across the admin portal and as the source of truth for official contact details."
        actions={
          <a href={waLink(draft.whatsapp || draft.phones[0] || "", "Hello C.A CHRIST NIG. LIMITED.")} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
            <Icon name="chat" />
            Test WhatsApp Line
          </a>
        }
      />

      <form onSubmit={handleSubmit}>
        <div className="form-layout">
          <div className="form-main">
            <section className="card">
              <div className="card-head">
                <div className="section-heading">
                  <span className="section-number">01</span>
                  <div>
                    <h2 className="card-title">Registered Company Profile</h2>
                    <p className="card-sub">Company name and the official email address used for quotations and correspondence.</p>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <div className="form-grid">
                  <label className="field">
                    <span className="field-label">Company Name <span className="required">*</span></span>
                    <input className="input" type="text" value={draft.name} onChange={(event) => update("name", event.target.value)} maxLength={160} required />
                    <span className="field-hint">Also updates the company name in General Settings.</span>
                  </label>
                  <label className="field">
                    <span className="field-label">Email Address <span className="required">*</span></span>
                    <input className="input" type="email" value={draft.email} onChange={(event) => update("email", event.target.value)} maxLength={160} required />
                  </label>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <div className="section-heading">
                  <span className="section-number">02</span>
                  <div>
                    <h2 className="card-title">Office Addresses</h2>
                    <p className="card-sub">Corporate office and branch office used on official documents and the public website.</p>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <div className="stack-sm">
                  <label className="field">
                    <span className="field-label">Corporate Office</span>
                    <textarea className="textarea" value={draft.corporateOffice} onChange={(event) => update("corporateOffice", event.target.value)} maxLength={500} style={{ minHeight: 80 }} />
                  </label>
                  <label className="field">
                    <span className="field-label">Branch Office</span>
                    <textarea className="textarea" value={draft.branchOffice} onChange={(event) => update("branchOffice", event.target.value)} maxLength={500} style={{ minHeight: 80 }} />
                  </label>
                </div>
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <div className="section-heading">
                  <span className="section-number">03</span>
                  <div>
                    <h2 className="card-title">Phone Numbers &amp; WhatsApp Line</h2>
                    <p className="card-sub">Numbers customers use to reach the procurement desk.</p>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <div className="form-grid">
                  <div className="field">
                    <span className="field-label">Phone Numbers <span className="required">*</span></span>
                    <div className="repeat-list">
                      {draft.phones.map((phone, index) => (
                        <div className="repeat-row" key={index} style={{ alignItems: "center" }}>
                          <label className="field">
                            <span className="sr-only">Phone number {index + 1}</span>
                            <input
                              className="input mono"
                              type="tel"
                              value={phone}
                              onChange={(event) => update("phones", draft.phones.map((entry, i) => (i === index ? event.target.value : entry)))}
                              placeholder="e.g. 08036694473"
                              maxLength={40}
                            />
                          </label>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => update("phones", draft.phones.length === 1 ? [""] : draft.phones.filter((_, i) => i !== index))}
                            aria-label={`Remove phone number ${index + 1}`}
                            disabled={draft.phones.length === 1}
                            style={{ color: "var(--red)" }}
                          >
                            <Icon name="delete" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button type="button" className="btn btn-outline btn-sm mt-8" onClick={() => update("phones", [...draft.phones, ""])} disabled={draft.phones.length >= 5}>
                      <Icon name="add" />
                      Add Phone Number
                    </button>
                  </div>
                  <div className="stack-sm">
                    <label className="field">
                      <span className="field-label">WhatsApp Number <span className="required">*</span></span>
                      <input className="input mono" type="tel" value={draft.whatsapp} onChange={(event) => update("whatsapp", event.target.value)} maxLength={40} required />
                      <span className="field-hint">Used to open WhatsApp chats with customers. Local numbers starting with 0 are converted to +234 automatically.</span>
                    </label>
                    <div className="inline-note">
                      <Icon name="info" />
                      <span>To change the default WhatsApp enquiry messages, visit <strong>Settings → WhatsApp Settings</strong>.</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <aside className="form-side">
            <section className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Profile Summary</h2>
                  <p className="card-sub">How the company details are presented.</p>
                </div>
              </div>
              <div className="card-body">
                <div className="flex items-center gap-12 mb-12">
                  <span className="brand-mark light" style={{ width: 46, height: 46 }}>CA</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 14, color: "var(--navy)", lineHeight: 1.35 }}>{draft.name || "Company Name"}</div>
                    <div className="small subtle">Port Harcourt, Rivers State, Nigeria</div>
                  </div>
                </div>
                <div className="meta-list">
                  <div className="meta-row"><span>Corporate Office</span><span style={{ maxWidth: "62%" }}>{draft.corporateOffice || "—"}</span></div>
                  <div className="meta-row"><span>Branch Office</span><span style={{ maxWidth: "62%" }}>{draft.branchOffice || "—"}</span></div>
                  <div className="meta-row"><span>Phone Numbers</span><span className="mono" style={{ whiteSpace: "pre-line" }}>{draft.phones.filter(Boolean).join("\n") || "—"}</span></div>
                  <div className="meta-row"><span>Email</span><span style={{ wordBreak: "break-word", maxWidth: "62%" }}>{draft.email || "—"}</span></div>
                  <div className="meta-row"><span>WhatsApp</span><span className="mono">{draft.whatsapp || "—"}</span></div>
                </div>
              </div>
            </section>

            <section className="card side-actions-card">
              <div className="card-body">
                <div className="side-actions">
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <span className="spinner" /> : <Icon name="save" />}
                    {saving ? "Saving…" : "Save Company Information"}
                  </button>
                </div>
                <p className="field-hint mt-12">Saving updates the admin portal company profile and the company name in General Settings.</p>
              </div>
            </section>
          </aside>
        </div>
      </form>
    </>
  );
}
