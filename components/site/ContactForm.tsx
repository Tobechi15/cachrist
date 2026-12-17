"use client";

import { useState } from "react";
import { SITE_CONTACT, siteCategories, whatsAppLink } from "@/lib/site-data";

export function ContactForm() {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState(siteCategories[0]?.name ?? "");
  const [message, setMessage] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = [
      `Hello ${SITE_CONTACT.name}, I would like to make an enquiry.`,
      `Full Name: ${name}`,
      company ? `Company / Organisation: ${company}` : null,
      `Phone / WhatsApp: ${phone}`,
      `Product Category: ${category}`,
      `Enquiry Details: ${message}`,
    ].filter(Boolean);
    window.open(whatsAppLink(lines.join("\n")), "_blank", "noopener");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-lg text-primary">Full Name</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-lg text-primary">Company / Organisation</span>
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company name"
            className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          />
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-lg text-primary">Phone / WhatsApp Number</span>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 0803..."
            className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-lg text-primary">Product Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          >
            {siteCategories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-lg text-primary">Enquiry Details &amp; Quantities</span>
        <textarea
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="List the products, specifications, and quantities you require..."
          className="w-full rounded-sm border border-outline-strong bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
        />
      </label>
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-lg hover:bg-primary transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          chat
        </span>
        <span>Submit Enquiry via WhatsApp</span>
      </button>
    </form>
  );
}
