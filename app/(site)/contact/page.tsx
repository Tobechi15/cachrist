import type { Metadata } from "next";
import { ContactForm } from "@/components/site/ContactForm";
import { SITE_CONTACT, whatsAppLink } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact C.A CHRIST NIG. LIMITED by phone, email, or WhatsApp for product enquiries, bulk orders and corporate quotations.",
};

export default function ContactPage() {
  return (
    <>
      <section className="bg-primary text-on-primary py-12 border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-2">
          <span className="font-label text-label-sm bg-accent text-on-accent px-2.5 py-1 rounded-sm self-start uppercase tracking-wider">
            Port Harcourt, Rivers State
          </span>
          <h1 className="font-headline text-display-lg-mobile sm:text-display-lg text-on-primary">
            Contact Our Procurement Team
          </h1>
          <p className="font-body text-body-lg text-on-surface-dark-muted max-w-2xl">
            Reach C.A CHRIST NIG. LIMITED by phone, email, or direct WhatsApp for product
            enquiries, bulk orders, and corporate quotations.
          </p>
        </div>
      </section>

      <section className="py-12 bg-surface-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-5">
              <h2 className="font-headline text-headline-sm text-primary border-b border-outline pb-3">
                {SITE_CONTACT.name}
              </h2>

              <div className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-accent text-title-md mt-0.5"
                  aria-hidden="true"
                >
                  corporate_fare
                </span>
                <div>
                  <h3 className="font-label text-label-lg text-primary">Corporate Office</h3>
                  <p className="font-body text-body-md text-on-surface-muted">
                    {SITE_CONTACT.corporateOffice}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-secondary text-title-md mt-0.5"
                  aria-hidden="true"
                >
                  storefront
                </span>
                <div>
                  <h3 className="font-label text-label-lg text-primary">Branch Office</h3>
                  <p className="font-body text-body-md text-on-surface-muted">
                    {SITE_CONTACT.branchOffice}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-secondary text-title-md mt-0.5"
                  aria-hidden="true"
                >
                  call
                </span>
                <div>
                  <h3 className="font-label text-label-lg text-primary">Phone Numbers</h3>
                  <div className="flex flex-wrap gap-3 font-mono text-mono-md text-secondary tabular-nums">
                    <a href={`tel:${SITE_CONTACT.phone1}`} className="hover:underline">
                      {SITE_CONTACT.phone1}
                    </a>
                    <span className="text-on-surface-muted">•</span>
                    <a href={`tel:${SITE_CONTACT.phone2}`} className="hover:underline">
                      {SITE_CONTACT.phone2}
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-secondary text-title-md mt-0.5"
                  aria-hidden="true"
                >
                  mail
                </span>
                <div>
                  <h3 className="font-label text-label-lg text-primary">Email Address</h3>
                  <a
                    href={`mailto:${SITE_CONTACT.email}`}
                    className="font-body text-body-md text-secondary hover:underline"
                  >
                    {SITE_CONTACT.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-secondary text-title-md mt-0.5"
                  aria-hidden="true"
                >
                  schedule
                </span>
                <div>
                  <h3 className="font-label text-label-lg text-primary">Business Hours</h3>
                  <p className="font-body text-body-md text-on-surface-muted">
                    {SITE_CONTACT.hours}
                  </p>
                </div>
              </div>

              <a
                href={whatsAppLink(
                  `Hello ${SITE_CONTACT.name}, I would like to make an enquiry.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-lg hover:bg-primary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chat
                </span>
                <span>Chat on WhatsApp ({SITE_CONTACT.phone1})</span>
              </a>
            </div>

            <div className="bg-surface border border-outline rounded-md p-6 flex flex-col gap-3">
              <h3 className="font-headline text-title-md text-primary">Office Location</h3>
              <div className="aspect-[16/9] bg-surface-container border border-outline rounded-sm flex flex-col items-center justify-center p-4 text-center gap-2">
                <span
                  className="material-symbols-outlined text-accent text-headline-lg"
                  aria-hidden="true"
                >
                  location_on
                </span>
                <p className="font-headline text-title-md text-primary">
                  Mile 3 Market, Diobu, Port Harcourt
                </p>
                <p className="font-body text-body-md text-on-surface-muted">
                  Rivers State, Nigeria (Corporate &amp; Branch Offices)
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-surface border border-outline rounded-md p-6 sm:p-8 flex flex-col gap-6">
            <div className="border-b border-outline pb-4">
              <h2 className="font-headline text-headline-md text-primary">
                Send a Product or Quotation Enquiry
              </h2>
              <p className="font-body text-body-md text-on-surface-muted mt-1">
                Fill out the details below to submit your enquiry directly to our WhatsApp
                procurement desk.
              </p>
            </div>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
