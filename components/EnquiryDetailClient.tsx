"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { EnquiryStatusBadge } from "@/components/Badges";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { useConfirm } from "@/components/ConfirmProvider";
import { addEnquiryNote, recordQuotation, updateEnquiryStatus } from "@/lib/actions/enquiries";
import { errorMessage, toast } from "@/lib/client";
import { CURRENCY_SYMBOL, ENQUIRY_STATUSES, formatDate, formatMoney, totalQuantity, waLink } from "@/lib/format";
import type { Currency, Enquiry, EnquiryStatus } from "@/lib/types";

export function EnquiryDetailClient({ enquiry }: { enquiry: Enquiry }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [status, setStatus] = useState<EnquiryStatus>(enquiry.status);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteForm, setQuoteForm] = useState<{ amount: string; currency: Currency; note: string }>({ amount: "", currency: "NGN", note: "" });
  const [isRefreshing, startRefresh] = useTransition();

  useEffect(() => {
    setStatus(enquiry.status);
  }, [enquiry.status]);

  useEffect(() => {
    if (!quoteOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && busy === null) setQuoteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quoteOpen, busy]);

  function refresh() {
    startRefresh(() => router.refresh());
  }

  const productSummary = enquiry.products.map((product) => `${product.name} (x${product.quantity})`).join(", ");
  const whatsappMessage = `Hello ${enquiry.customerName}, this is C.A CHRIST NIG. LIMITED following up on your enquiry ${enquiry.ref} for ${productSummary}.`;

  async function applyStatus(next: EnquiryStatus) {
    if (busy) return;
    if (next === enquiry.status) {
      setStatus(next);
      toast(`This enquiry is already marked as ${next}.`, "info");
      return;
    }
    if (next === "Completed" || next === "Cancelled") {
      const ok = await confirm({
        title: next === "Completed" ? "Mark enquiry as completed?" : "Cancel this enquiry?",
        message:
          next === "Completed"
            ? "This records that the customer's request has been fully handled. The enquiry remains available in the Completed tab."
            : "This records that the enquiry will not proceed. You can still reopen it later by changing its status.",
        confirmLabel: next === "Completed" ? "Mark Completed" : "Cancel Enquiry",
        cancelLabel: "Go Back",
        danger: next === "Cancelled",
        icon: next === "Completed" ? "task_alt" : "cancel",
      });
      if (!ok) {
        setStatus(enquiry.status);
        return;
      }
    }

    setBusy("status");
    try {
      const result = await updateEnquiryStatus(enquiry.id, next);
      if (!result.ok) {
        toast(result.error ?? "Could not update the enquiry status.", "error");
        setStatus(enquiry.status);
        return;
      }
      setStatus(next);
      toast(`Enquiry status updated to ${next}.`);
      refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
      setStatus(enquiry.status);
    } finally {
      setBusy(null);
    }
  }

  async function handleAddNote() {
    if (busy) return;
    if (!note.trim()) {
      toast("Write an internal note before adding it.", "error");
      return;
    }
    setBusy("note");
    try {
      const result = await addEnquiryNote(enquiry.id, note.trim());
      if (!result.ok) {
        toast(result.error ?? "Could not add the note.", "error");
        return;
      }
      setNote("");
      toast("Internal note added.");
      refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  function openQuoteModal() {
    setQuoteForm({
      amount: enquiry.quotation ? String(enquiry.quotation.amount) : "",
      currency: enquiry.quotation?.currency ?? "NGN",
      note: enquiry.quotation?.note ?? "",
    });
    setQuoteOpen(true);
  }

  async function handleRecordQuote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const amount = Number(quoteForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast("Enter a quotation amount greater than zero.", "error");
      return;
    }
    setBusy("quotation");
    try {
      const result = await recordQuotation(enquiry.id, { amount, currency: quoteForm.currency, note: quoteForm.note.trim() });
      if (!result.ok) {
        toast(result.error ?? "Could not record the quotation.", "error");
        return;
      }
      setQuoteOpen(false);
      setStatus("Quoted");
      toast(enquiry.quotation ? "Quotation updated." : "Quotation recorded and enquiry marked as Quoted.");
      refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        back={{ href: "/admin/enquiries", label: "Back to Enquiries" }}
        eyebrow="Enquiry Details"
        title={`Enquiry ${enquiry.ref}`}
        subtitle={`${enquiry.customerName} · Received ${formatDate(enquiry.createdAt, true)}${isRefreshing ? " · refreshing…" : ""}`}
        actions={
          <a href={waLink(enquiry.phone, whatsappMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <Icon name="chat" />
            Open WhatsApp
          </a>
        }
      />

      <div className="dash-grid">
        <div className="stack">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Customer Information</h2>
                <p className="card-sub">Who made this enquiry and how to reach them.</p>
              </div>
              <EnquiryStatusBadge status={enquiry.status} />
            </div>
            <div className="card-body">
              <div className="form-grid">
                <div>
                  <div className="kpi-label">Customer Name</div>
                  <div className="strong mt-4" style={{ fontSize: 14 }}>{enquiry.customerName}</div>
                </div>
                <div>
                  <div className="kpi-label">Phone Number</div>
                  <a href={`tel:${enquiry.phone}`} className="link mono mt-4" style={{ display: "inline-block" }}>{enquiry.phone}</a>
                </div>
                <div>
                  <div className="kpi-label">Email Address</div>
                  {enquiry.email ? (
                    <a href={`mailto:${enquiry.email}`} className="link mt-4" style={{ display: "inline-block", wordBreak: "break-word" }}>{enquiry.email}</a>
                  ) : (
                    <div className="muted mt-4">Not provided</div>
                  )}
                </div>
                <div>
                  <div className="kpi-label">Enquiry Reference</div>
                  <div className="mono strong mt-4" style={{ color: "var(--navy)" }}>{enquiry.ref}</div>
                </div>
                <div>
                  <div className="kpi-label">Enquiry Date</div>
                  <div className="mt-4">{formatDate(enquiry.createdAt, true)}</div>
                </div>
                <div>
                  <div className="kpi-label">Last Updated</div>
                  <div className="mt-4">{formatDate(enquiry.updatedAt, true)}</div>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Requested Products</h2>
                <p className="card-sub">{enquiry.products.length} product line{enquiry.products.length === 1 ? "" : "s"} on this enquiry.</p>
              </div>
              <span className="badge badge-outline">{totalQuantity(enquiry.products)} units total</span>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product Requested</th>
                    <th className="text-right">Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  {enquiry.products.map((product, index) => (
                    <tr key={`${product.name}-${index}`}>
                      <td>
                        <div className="cell-main">
                          <span className="thumb thumb-sm"><Icon name="inventory_2" /></span>
                          <span className="cell-title">{product.name}</span>
                        </div>
                      </td>
                      <td className="text-right mono strong">{product.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card-foot">
              <span className="small subtle">Total requested quantity</span>
              <span className="mono strong" style={{ color: "var(--navy)" }}>{totalQuantity(enquiry.products)}</span>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Customer Requirements</h2>
                <p className="card-sub">Details provided by the customer for this request.</p>
              </div>
            </div>
            <div className="card-body">
              {enquiry.requirements ? (
                <p className="muted" style={{ whiteSpace: "pre-line", lineHeight: 1.7, fontSize: 14 }}>{enquiry.requirements}</p>
              ) : (
                <p className="subtle">No additional requirements were recorded for this enquiry.</p>
              )}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Internal Notes</h2>
                <p className="card-sub">Visible to administrators only. Use these to record calls, availability checks and reminders.</p>
              </div>
              <span className="badge badge-outline">{enquiry.notes.length} note{enquiry.notes.length === 1 ? "" : "s"}</span>
            </div>
            <div className="card-body">
              {enquiry.notes.length === 0 ? (
                <p className="subtle mb-16">No internal notes yet.</p>
              ) : (
                <div className="mb-16">
                  {enquiry.notes.map((item, index) => (
                    <div className="note-box" key={`${item.date}-${index}`}>
                      <span className="note-time">{formatDate(item.date, true)}</span>
                      {item.text}
                    </div>
                  ))}
                </div>
              )}
              <label className="field">
                <span className="field-label">Add Internal Note</span>
                <textarea
                  className="textarea"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="e.g. Called customer — confirmed 44 mm diameter and delivery to Onne Port."
                  maxLength={2000}
                  style={{ minHeight: 84 }}
                />
              </label>
              <div className="flex items-center justify-between gap-12 flex-wrap mt-8">
                <span className="field-hint">{note.length}/2000 characters</span>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleAddNote} disabled={busy !== null}>
                  {busy === "note" ? <span className="spinner" /> : <Icon name="note_add" />}
                  {busy === "note" ? "Adding note…" : "Add Internal Note"}
                </button>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Follow-up History</h2>
                <p className="card-sub">A chronological record of this enquiry, from creation to the latest update.</p>
              </div>
            </div>
            <div className="card-body">
              {enquiry.followUps.length === 0 ? (
                <p className="subtle">No follow-up activity has been recorded yet.</p>
              ) : (
                <div className="timeline">
                  {[...enquiry.followUps].reverse().map((item, index) => (
                    <div className="timeline-item" key={`${item.date}-${index}`}>
                      <span className={`timeline-dot ${item.type}`} />
                      <div className="timeline-text">{item.text}</div>
                      <div className="timeline-time">{formatDate(item.date, true)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="dash-side">
          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Update Status</h2>
                <p className="card-sub">Keep the enquiry pipeline accurate.</p>
              </div>
            </div>
            <div className="card-body">
              <div className="flex items-center justify-between gap-8 mb-12">
                <span className="small subtle">Current status</span>
                <EnquiryStatusBadge status={enquiry.status} />
              </div>
              <label className="field">
                <span className="field-label">New Status</span>
                <select className="select" value={status} onChange={(event) => setStatus(event.target.value as EnquiryStatus)} disabled={busy !== null}>
                  {ENQUIRY_STATUSES.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
              <div className="side-actions mt-12">
                <button type="button" className="btn btn-blue" onClick={() => applyStatus(status)} disabled={busy !== null}>
                  {busy === "status" ? <span className="spinner" /> : <Icon name="sync" />}
                  {busy === "status" ? "Updating…" : "Update Status"}
                </button>
              </div>

              <div className="divider mt-16 mb-12" />

              <div className="side-actions">
                <button type="button" className="btn btn-outline" onClick={openQuoteModal} disabled={busy !== null}>
                  <Icon name="request_quote" />
                  {enquiry.quotation ? "Update Quotation" : "Record Quotation"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => applyStatus("Completed")}
                  disabled={busy !== null || enquiry.status === "Completed"}
                  style={{ color: "var(--green)", borderColor: "#b7d9c3" }}
                >
                  <Icon name="task_alt" />
                  Mark as Completed
                </button>
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={() => applyStatus("Cancelled")}
                  disabled={busy !== null || enquiry.status === "Cancelled"}
                >
                  <Icon name="cancel" />
                  Mark as Cancelled
                </button>
              </div>
              <p className="field-hint mt-12">Recording a quotation automatically moves this enquiry to Quoted.</p>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Quotation</h2>
                <p className="card-sub">The latest quotation shared with the customer.</p>
              </div>
              {enquiry.quotation ? <span className="badge badge-blue">Recorded</span> : <span className="badge badge-gray">Not recorded</span>}
            </div>
            <div className="card-body">
              {enquiry.quotation ? (
                <>
                  <div className="kpi-label">Quotation Value</div>
                  <div className="price-display mt-4">{formatMoney(enquiry.quotation.amount, enquiry.quotation.currency)}</div>
                  <div className="small subtle mt-4">Recorded {formatDate(enquiry.quotation.date, true)}</div>
                  {enquiry.quotation.note ? (
                    <>
                      <div className="divider mt-16 mb-12" />
                      <div className="kpi-label mb-8">Quotation Note</div>
                      <p className="muted" style={{ whiteSpace: "pre-line", lineHeight: 1.6 }}>{enquiry.quotation.note}</p>
                    </>
                  ) : null}
                  <button type="button" className="btn btn-outline btn-sm w-full mt-16" onClick={openQuoteModal} disabled={busy !== null}>
                    <Icon name="edit" />
                    Update Quotation
                  </button>
                </>
              ) : (
                <div className="text-center" style={{ padding: "10px 0 4px" }}>
                  <span className="empty-icon"><Icon name="request_quote" /></span>
                  <div className="empty-title">No quotation recorded yet</div>
                  <p className="empty-text mt-4">Once you send pricing to the customer, record the amount and notes here.</p>
                  <button type="button" className="btn btn-outline btn-sm mt-12" onClick={openQuoteModal} disabled={busy !== null}>
                    <Icon name="add" />
                    Record Quotation
                  </button>
                </div>
              )}
            </div>
          </section>

          <div className="inline-note">
            <Icon name="chat" />
            <span>
              Use <strong>Open WhatsApp</strong> to continue the conversation on the customer&apos;s phone number ({enquiry.phone}). Messages are not sent automatically from this dashboard.
            </span>
          </div>
        </aside>
      </div>

      {quoteOpen ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && busy === null) setQuoteOpen(false); }}>
          <div className="modal modal-md" role="dialog" aria-modal="true" aria-labelledby="quote-modal-title">
            <div className="modal-head">
              <div>
                <h2 id="quote-modal-title" className="modal-title">{enquiry.quotation ? "Update Quotation" : "Record Quotation"}</h2>
                <p className="modal-sub">Record the quotation sent to {enquiry.customerName}. Saving marks this enquiry as Quoted.</p>
              </div>
              <button type="button" className="modal-close" onClick={() => setQuoteOpen(false)} disabled={busy !== null} aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <form onSubmit={handleRecordQuote}>
              <div className="modal-body">
                <div className="form-grid">
                  <label className="field">
                    <span className="field-label">Quotation Amount <span className="required">*</span></span>
                    <span className="input-group">
                      <span className="input-prefix">{CURRENCY_SYMBOL[quoteForm.currency]}</span>
                      <input
                        className="input mono"
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        value={quoteForm.amount}
                        onChange={(event) => setQuoteForm({ ...quoteForm, amount: event.target.value })}
                        placeholder="0.00"
                        autoFocus
                      />
                    </span>
                  </label>
                  <label className="field">
                    <span className="field-label">Currency</span>
                    <select className="select" value={quoteForm.currency} onChange={(event) => setQuoteForm({ ...quoteForm, currency: event.target.value as Currency })}>
                      <option value="NGN">NGN — Nigerian Naira (₦)</option>
                      <option value="USD">USD — US Dollar ($)</option>
                    </select>
                  </label>
                  <label className="field field-full">
                    <span className="field-label">Quotation Note</span>
                    <textarea
                      className="textarea"
                      value={quoteForm.note}
                      onChange={(event) => setQuoteForm({ ...quoteForm, note: event.target.value })}
                      placeholder="e.g. Quotation QT-2026-015. Valid for 14 days. Includes delivery to Port Harcourt."
                      maxLength={1000}
                    />
                    <span className="field-hint">Optional reference, validity period, delivery terms or anything agreed with the customer.</span>
                  </label>
                </div>
                {quoteForm.amount && Number(quoteForm.amount) > 0 ? (
                  <p className="small subtle mt-12">
                    Preview: <strong className="text-navy mono">{formatMoney(Number(quoteForm.amount), quoteForm.currency)}</strong>
                  </p>
                ) : null}
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setQuoteOpen(false)} disabled={busy !== null}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={busy !== null}>
                  {busy === "quotation" ? <span className="spinner" /> : <Icon name="save" />}
                  {busy === "quotation" ? "Saving…" : "Save Quotation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
