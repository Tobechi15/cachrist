import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONTACT, SITE_IMAGES_PUBLIC as IMG } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about C.A CHRIST NIG. LIMITED, a wholly indigenous Nigerian supplier of marine, safety, oilfield and industrial equipment based in Port Harcourt.",
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-primary text-on-primary py-12 sm:py-16 border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-3">
          <span className="font-label text-label-sm bg-accent text-on-accent px-2.5 py-1 rounded-sm self-start uppercase tracking-wider">
            Corporate Profile
          </span>
          <h1 className="font-headline text-display-lg-mobile sm:text-display-lg text-on-primary">
            About {SITE_CONTACT.name}
          </h1>
          <p className="font-body text-body-lg text-on-surface-dark-muted max-w-3xl">
            A wholly indigenous Nigerian company committed to safety excellence, technical
            reliability, and dependable industrial and marine supply.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                Introduction &amp; Safety Philosophy
              </span>
              <h2 className="font-headline text-headline-lg text-primary">
                Your Safety Is Our Paramount Commitment.
              </h2>
              <p className="font-body text-body-lg text-on-surface-muted text-pretty">
                Establishing clear safety policies and work procedures is fundamental to
                operational excellence in any industry. Without documented safety standards, can
                safety truly become part of your organizational culture?
              </p>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                At C.A CHRIST NIG. LIMITED, we recognize that expectations must be clearly
                communicated, both verbally and in writing. While employee training is essential,
                properly documented policies provide legal protection, prevent misunderstandings
                and close operational loopholes.
              </p>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Well-crafted safety protocols protect both your workforce and your business while
                enabling operational flexibility. Creating safe and healthy work environments is
                not just regulatory compliance; it is a mark of a responsible organization.
              </p>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                As your trusted partner in safety solutions, this catalogue presents essential
                equipment to support your safety programs. We provide the tools that enable you to
                demonstrate your commitment to worker safety alongside production, quality and
                customer service.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] rounded-md overflow-hidden border border-outline bg-surface-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={IMG.about}
                  alt="C.A CHRIST NIG. LIMITED safety and marine personnel"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-surface-subtle border-y border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-surface border border-outline rounded-md p-6 sm:p-10 flex flex-col gap-5">
            <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
              Who We Are
            </span>
            <h2 className="font-headline text-headline-lg text-primary">About the Company</h2>
            <p className="font-body text-body-lg text-on-surface text-pretty max-w-4xl">
              We are C.A. CHRIST NIG. LIMITED, a wholly indigenous company, duly registered in
              Nigeria and fully managed by a competent workforce.
            </p>
            <p className="font-body text-body-lg text-on-surface-muted text-pretty max-w-4xl">
              We are dealers, sellers and suppliers of Safety &amp; Marine Wear, Building
              Materials, Welding Equipment, Oil Tools and General Contractors.
            </p>
            <p className="font-body text-body-lg text-on-surface-muted text-pretty max-w-4xl">
              We have acquired the necessary machinery, experience and manpower to meet our
              customers&apos; various needs. Over the years, we have built a reputation as a reliable
              product and service delivery company, with a commitment to customer satisfaction.
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          <article className="bg-primary text-on-primary rounded-md p-6 sm:p-8 flex flex-col gap-3">
            <span
              className="material-symbols-outlined text-accent text-headline-md"
              aria-hidden="true"
            >
              flag
            </span>
            <h3 className="font-headline text-headline-md text-on-primary">Mission Statement</h3>
            <p className="font-body text-body-md text-on-surface-dark-muted text-pretty">
              Our mission is to provide elevated value services to customers through total
              obligation to innovate engineering and the best combination of technical resources
              for the benefit of society.
            </p>
          </article>
          <article className="bg-surface-dark text-on-surface-dark rounded-md p-6 sm:p-8 flex flex-col gap-3">
            <span
              className="material-symbols-outlined text-accent text-headline-md"
              aria-hidden="true"
            >
              visibility
            </span>
            <h3 className="font-headline text-headline-md text-on-surface-dark">
              Vision Statement
            </h3>
            <p className="font-body text-body-md text-on-surface-dark-muted text-pretty">
              To build a reliable customer-oriented company that rests on honesty, integrity and
              efficiency to ensure allegiance to quality assurance, quality control and
              clients&apos; satisfaction.
            </p>
          </article>
          <article className="bg-surface-subtle border border-outline rounded-md p-6 sm:p-8 flex flex-col gap-3">
            <span
              className="material-symbols-outlined text-accent text-headline-md"
              aria-hidden="true"
            >
              trending_up
            </span>
            <h3 className="font-headline text-headline-md text-primary">Corporate Objectives</h3>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              In terms of quality products and fast-track service delivery, we aim to set a pace
              throughout the industry, maintaining our foothold in the Nigerian market through
              competitive pricing and the development of personal relationships with customers.
            </p>
          </article>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-subtle border border-outline rounded-md p-6">
            <div>
              <h3 className="font-headline text-title-md text-primary">Visit our offices</h3>
              <p className="font-body text-body-md text-on-surface-muted mt-1 max-w-2xl">
                {SITE_CONTACT.corporateOffice} Branch: {SITE_CONTACT.branchOffice}
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center px-5 py-3 rounded-sm bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors"
            >
              Contact Our Team
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
