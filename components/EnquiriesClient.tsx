"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { EnquiryStatusBadge } from "@/components/Badges";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { createEnquiry } from "@/lib/actions/enquiries";
import { errorMessage, toast } from "@/lib/client";
import { ENQUIRY_STATUSES, formatDate, totalQuantity, truncate, waLink } from "@/lib/format";
import type { Enquiry, EnquiryStatus } from "@/lib/types";

const PER_PAGE = 8;

function nowLocalInput(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EnquiriesClient({
  enquiries,
  initialStatus,
  productOptions,
}: {
  enquiries: Enquiry[];
  initialStatus: string;
  productOptions: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(ENQUIRY_STATUSES.includes(initialStatus as EnquiryStatus) ? initialStatus : "");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ customerName: "", phone: "", email: "", date: "", requirements: "" });
  const [rows, setRows] = useState<{ name: string; quantity: number }[]>([{ name: "", quantity: 1 }]);

  useEffect(() => {
    setStatusFilter(ENQUIRY_STATUSES.includes(initialStatus as EnquiryStatus) ? initialStatus : "");
    setPage(1);
  }, [initialStatus]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, saving]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { "": enquiries.length };
    for (const status of ENQUIRY_STATUSES) map[status] = enquiries.filter((item) => item.status === status).length;
    return map;
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((enquiry) => {
      const matchesStatus = !statusFilter || enquiry.status === statusFilter;
      const haystack = [
        enquiry.ref,
        enquiry.customerName,
        enquiry.phone,
        enquiry.email,
        ...enquiry.products.map((product) => product.name),
      ]
        .join(" ")
        .toLowerCase();
      return matchesStatus && (!q || haystack.includes(q));
    });
  }, [enquiries, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  function openModal() {
    setForm({ customerName: "", phone: "", email: "", date: nowLocalInput(), requirements: "" });
    setRows([{ name: "", quantity: 1 }]);
    setModalOpen(true);
  }

  function updateRow(index: number, field: "name" | "quantity", value: string) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, [field]: field === "quantity" ? Math.max(1, Number(value) || 1) : value } : row)));
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!form.customerName.trim()) {
      toast("Enter the customer name.", "error");
      return;
    }
    if (!form.phone.trim()) {
      toast("Enter the customer phone number.", "error");
      return;
    }
    const products = rows
      .map((row) => ({ name: row.name.trim(), quantity: Math.max(1, Math.trunc(Number(row.quantity) || 1)) }))
      .filter((row) => row.name.length > 0);
    if (products.length === 0) {
      toast("Add at least one requested product.", "error");
      return;
    }

    setSaving(true);
    try {
      const result = await createEnquiry({
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        requirements: form.requirements.trim(),
        date: form.date ? new Date(form.date).toISOString() : undefined,
        products,
      });
      if (!result.ok || !result.data) {
        toast(result.error ?? "Could not record the enquiry.", "error");
        setSaving(false);
        return;
      }
      toast("Enquiry recorded. You can now track follow-up on the enquiry page.");
      setModalOpen(false);
      router.push(`/admin/enquiries/${result.data.id}`);
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Customers"
        title="Quotations & Enquiries"
        subtitle="Record and track customer quotation requests, WhatsApp follow-ups and submitted quotations."
        actions={
          <button type="button" className="btn btn-primary" onClick={openModal}>
            <Icon name="add" />
            Record Enquiry
          </button>
        }
      />

      <div className="notice notice-info mb-20">
        <Icon name="info" />
        <span>
          <strong>Manual tracking:</strong> Website enquiries begin when a customer clicks a WhatsApp quotation or order button. WhatsApp conversations do not appear here automatically — record each enquiry manually when it arrives so the team can track status, notes and quotations in one place.
        </span>
      </div>

      <section className="card">
        <div className="tabs" role="tablist" aria-label="Filter enquiries by status">
          {["", ...ENQUIRY_STATUSES].map((status) => (
            <button
              key={status || "all"}
              type="button"
              role="tab"
              aria-selected={statusFilter === status}
              className={`tab ${statusFilter === status ? "active" : ""}`}
              onClick={() => { setStatusFilter(status); setPage(1); }}
            >
              {status || "All Enquiries"}
              <span className="tab-count">{counts[status] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="toolbar">
          <div className="search-box">
            <Icon name="search" />
            <input
              className="input"
              type="search"
              placeholder="Search reference, customer, phone or product…"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              aria-label="Search enquiries"
            />
          </div>
          <span className="small subtle" style={{ marginLeft: "auto" }}>
            {filtered.length} enquir{filtered.length === 1 ? "y" : "ies"}{statusFilter ? ` with status “${statusFilter}”` : ""}
          </span>
        </div>

        {paged.length === 0 ? (
          <EmptyState
            icon={enquiries.length === 0 ? "request_quote" : "search_off"}
            title={enquiries.length === 0 ? "No enquiries recorded yet" : statusFilter ? `No ${statusFilter.toLowerCase()} enquiries` : "No enquiries match your search"}
            text={
              enquiries.length === 0
                ? "When a customer sends a WhatsApp quotation request, record it here to start tracking the follow-up."
                : "Try a different status tab or search term, or record a new enquiry."
            }
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openModal}>
                <Icon name="add" />
                Record Enquiry
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table table-wide" style={{ minWidth: 1120 }}>
              <thead>
                <tr>
                  <th>Enquiry Reference</th>
                  <th>Customer Name</th>
                  <th>Phone Number</th>
                  <th>Email</th>
                  <th>Products Requested</th>
                  <th>Quantity</th>
                  <th>Enquiry Date</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((enquiry) => {
                  const message = `Hello ${enquiry.customerName}, thank you for contacting C.A CHRIST NIG. LIMITED regarding your request for ${enquiry.products.map((product) => `${product.name} (x${product.quantity})`).join(", ")}. We are reviewing your enquiry and will get back to you shortly.`;
                  return (
                    <tr key={enquiry.id}>
                      <td>
                        <Link href={`/admin/enquiries/${enquiry.id}`} className="mono strong text-blue nowrap">{enquiry.ref}</Link>
                      </td>
                      <td>
                        <Link href={`/admin/enquiries/${enquiry.id}`} className="cell-title">{enquiry.customerName}</Link>
                      </td>
                      <td className="mono nowrap">{enquiry.phone}</td>
                      <td className="subtle" style={{ maxWidth: 190 }}>
                        {enquiry.email ? <span title={enquiry.email}>{truncate(enquiry.email, 28)}</span> : "—"}
                      </td>
                      <td style={{ maxWidth: 220 }}>
                        {enquiry.products[0] ? (
                          <>
                            <span style={{ display: "block", fontWeight: 500 }}>{truncate(enquiry.products[0].name, 32)}</span>
                            {enquiry.products.length > 1 ? <span className="cell-sub">+{enquiry.products.length - 1} more product{enquiry.products.length - 1 === 1 ? "" : "s"}</span> : null}
                          </>
                        ) : (
                          <span className="subtle">—</span>
                        )}
                      </td>
                      <td className="tabular strong">{totalQuantity(enquiry.products)}</td>
                      <td className="nowrap subtle">{formatDate(enquiry.createdAt)}</td>
                      <td><EnquiryStatusBadge status={enquiry.status} /></td>
                      <td className="text-right">
                        <div className="actions">
                          <Link href={`/admin/enquiries/${enquiry.id}`} className="btn btn-outline btn-sm">
                            View
                            <Icon name="chevron_right" />
                          </Link>
                          <a
                            href={waLink(enquiry.phone, message)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-whatsapp btn-icon btn-sm"
                            title="Open WhatsApp conversation"
                            aria-label={`Open WhatsApp conversation with ${enquiry.customerName}`}
                          >
                            <Icon name="chat" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="pagination">
            <span>
              Showing <strong className="text-navy">{(currentPage - 1) * PER_PAGE + 1}–{Math.min(currentPage * PER_PAGE, filtered.length)}</strong> of <strong className="text-navy">{filtered.length}</strong> enquiries
            </span>
            <div className="pager">
              <button type="button" className="page-btn" onClick={() => setPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} aria-label="Previous page">
                <Icon name="chevron_left" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" className={`page-btn ${n === currentPage ? "active" : ""}`} onClick={() => setPage(n)} aria-current={n === currentPage ? "page" : undefined}>
                  {n}
                </button>
              ))}
              <button type="button" className="page-btn" onClick={() => setPage(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} aria-label="Next page">
                <Icon name="chevron_right" />
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {modalOpen ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalOpen(false); }}>
          <div className="modal modal-lg" role="dialog" aria-modal="true" aria-labelledby="new-enquiry-title">
            <div className="modal-head">
              <div>
                <h2 id="new-enquiry-title" className="modal-title">Record Enquiry</h2>
                <p className="modal-sub">Enter a customer request received by WhatsApp, phone or walk-in. Fields marked * are required.</p>
              </div>
              <button type="button" className="modal-close" onClick={() => setModalOpen(false)} disabled={saving} aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <label className="field">
                    <span className="field-label">Customer Name <span className="required">*</span></span>
                    <input className="input" type="text" value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} placeholder="e.g. Bonny Marine Logistics Ltd" maxLength={160} />
                  </label>
                  <label className="field">
                    <span className="field-label">Phone Number <span className="required">*</span></span>
                    <input className="input mono" type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="e.g. 08036694473" maxLength={40} />
                  </label>
                  <label className="field">
                    <span className="field-label">Email Address</span>
                    <input className="input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Optional" maxLength={160} />
                  </label>
                  <label className="field">
                    <span className="field-label">Enquiry Date &amp; Time</span>
                    <input className="input" type="datetime-local" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
                    <span className="field-hint">Defaults to now. Change it if the enquiry came in earlier.</span>
                  </label>
                </div>

                <div className="divider mt-20 mb-16" />

                <div className="flex items-center justify-between gap-12 flex-wrap mb-8">
                  <div>
                    <span className="field-label">Products Requested <span className="required">*</span></span>
                    <div className="field-hint">Pick a catalogue product or type any item the customer asked for.</div>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setRows((current) => [...current, { name: "", quantity: 1 }])}>
                    <Icon name="add" />
                    Add Product
                  </button>
                </div>
                <datalist id="enquiry-product-list">
                  {productOptions.map((product) => (
                    <option key={product.id} value={product.name} />
                  ))}
                </datalist>

                <div className="stack-sm">
                  {rows.map((row, index) => (
                    <div className="spec-row" key={index} style={{ gridTemplateColumns: "minmax(0, 1fr) 110px 36px" }}>
                      <input
                        className="input"
                        type="text"
                        list="enquiry-product-list"
                        value={row.name}
                        onChange={(event) => updateRow(index, "name", event.target.value)}
                        placeholder="Product or item requested"
                        aria-label={`Requested product ${index + 1}`}
                        maxLength={180}
                      />
                      <input
                        className="input mono"
                        type="number"
                        min={1}
                        step={1}
                        value={row.quantity}
                        onChange={(event) => updateRow(index, "quantity", event.target.value)}
                        aria-label={`Quantity for product ${index + 1}`}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => setRows((current) => (current.length === 1 ? [{ name: "", quantity: 1 }] : current.filter((_, i) => i !== index)))}
                        aria-label={`Remove requested product ${index + 1}`}
                        style={{ color: "var(--red)" }}
                        disabled={rows.length === 1}
                      >
                        <Icon name="delete" />
                      </button>
                    </div>
                  ))}
                </div>

                <label className="field mt-16">
                  <span className="field-label">Customer Requirements</span>
                  <textarea
                    className="textarea"
                    value={form.requirements}
                    onChange={(event) => setForm({ ...form, requirements: event.target.value })}
                    placeholder="Sizes, quantities, delivery location, required date, certification or any other details from the customer."
                    maxLength={4000}
                  />
                </label>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <span className="spinner" /> : <Icon name="save" />}
                  {saving ? "Recording…" : "Record Enquiry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
