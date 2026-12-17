import Link from "next/link";
import { ProductCard } from "@/components/site/ProductCard";
import {
  SITE_CONTACT,
  SITE_IMAGES_PUBLIC as IMG,
  featuredProducts,
  siteCategories,
  whatsAppLink,
} from "@/lib/site-data";

const BENEFITS = [
  {
    icon: "local_shipping",
    title: "Reliable Product Supply",
    text: "Consistent stock availability and fast-track dispatch across Nigeria.",
  },
  {
    icon: "payments",
    title: "Competitive Pricing",
    text: "Transparent B2B quotations tailored for bulk and contract orders.",
  },
  {
    icon: "verified_user",
    title: "Quality Assurance",
    text: "Strict quality control on all ropes, safety gear, and oilfield tools.",
  },
  {
    icon: "engineering",
    title: "Experienced Workforce",
    text: "Managed by a competent indigenous team with industry expertise.",
  },
  {
    icon: "handshake",
    title: "Customer Satisfaction",
    text: "Dedicated personal relationships and responsive WhatsApp support.",
  },
];

export default function MarketingHomePage() {
  const ropeCategory = siteCategories.find((c) => c.slug === "marine-mooring-ropes");
  const otherCategories = siteCategories.filter((c) => c.id !== ropeCategory?.id);
  const featured = featuredProducts.slice(0, 4);

  return (
    <>
      {/* Hero */}
      <section className="bg-primary text-on-primary border-b border-outline-strong/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col gap-5">
              <span className="font-label text-label-sm text-on-surface-dark-muted uppercase tracking-widest">
                Port Harcourt, Rivers State • Indigenous Nigerian Supplier
              </span>
              <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-on-primary text-balance">
                Your Trusted Partner in Marine, Oil &amp; Gas Supplies.
              </h1>
              <p className="font-body text-body-lg text-on-surface-dark-muted text-pretty max-w-xl">
                Reliable suppliers of marine ropes, mooring equipment, safety wear, oil tools and
                industrial materials. Delivering quality products and dependable service to
                businesses across Nigeria.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/products"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-sm bg-accent text-on-accent font-label text-label-lg hover:bg-on-accent-container transition-colors duration-state-change"
                >
                  <span>Explore Our Products</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-sm bg-secondary text-on-secondary font-label text-label-lg hover:bg-on-secondary-container transition-colors duration-state-change"
                >
                  Request a Quote
                </Link>
              </div>
              <div className="pt-5 mt-1 border-t border-outline-strong/30 flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 font-label text-label-sm text-on-surface-dark">
                  <span
                    className="material-symbols-outlined text-on-surface-dark-muted text-title-md"
                    aria-hidden="true"
                  >
                    verified
                  </span>
                  Quality Products. Reliable Supply. Customer Satisfaction.
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col">
              <div className="rounded-md overflow-hidden border border-outline-strong/30 bg-surface-dark">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={IMG.hero}
                    alt="Heavy-duty marine mooring hawsers secured on an offshore supply vessel deck at port"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="bg-surface-dark px-5 py-4 border-t border-outline-strong/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-headline text-title-md text-on-surface-dark">
                      Direct Procurement Desk
                    </span>
                    <span className="font-body text-body-md text-on-surface-dark-muted tabular-nums">
                      Mile 3 Market, Port Harcourt • {SITE_CONTACT.phone1}
                    </span>
                  </div>
                  <a
                    href={whatsAppLink(
                      `Hello ${SITE_CONTACT.name}, I would like to request a quotation.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-lg hover:bg-secondary transition-colors duration-state-change shrink-0"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      chat
                    </span>
                    <span>Enquire on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="py-12 sm:py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                Supply Range
              </span>
              <h2 className="font-headline text-headline-lg text-primary">
                Core Product Categories
              </h2>
              <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                Comprehensive marine, offshore, and industrial stock engineered for demanding
                Nigerian operational environments.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-secondary hover:text-primary shrink-0"
            >
              <span>View Full Catalogue</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>

          {ropeCategory && (
            <div className="mb-6">
              <Link
                href={`/products?category=${encodeURIComponent(ropeCategory.name)}`}
                className="group grid grid-cols-1 lg:grid-cols-12 bg-surface-subtle border-2 border-primary rounded-md overflow-hidden hover:border-secondary transition-colors duration-state-change"
              >
                <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto bg-surface-container overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={IMG.rope}
                    alt="Marine and Mooring Ropes in warehouse"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-surface-enter"
                  />
                </div>
                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center gap-4">
                  <div className="inline-flex items-center gap-2 self-start px-2.5 py-1 rounded-sm bg-accent text-on-accent font-label text-label-sm uppercase tracking-wider">
                    Flagship Category
                  </div>
                  <h3 className="font-headline text-headline-md text-primary group-hover:text-secondary transition-colors">
                    {ropeCategory.name}
                  </h3>
                  <p className="font-body text-body-lg text-on-surface-muted text-pretty">
                    Our core specialty: Tiger Ropes, Superflex, 3-Strand &amp; 8-Strand Nylon and
                    Polypropylene hawsers, Messenger/Flagline, Heaving Lines, Braided Ropes, Twin
                    Ropes, and heavy-duty Mooring Ropes.
                  </p>
                  <p className="font-mono text-mono-md text-secondary pt-1">
                    3-Strand &amp; 8-Strand • Nylon &amp; Polypropylene • 13+ Rope Lines
                  </p>
                  <span className="inline-flex items-center gap-2 font-label text-label-lg text-accent pt-2">
                    Browse Marine &amp; Mooring Ropes
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                </div>
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {otherCategories.map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${encodeURIComponent(category.name)}`}
                className="group bg-surface border border-outline rounded-md overflow-hidden flex flex-col hover:border-primary transition-colors duration-state-change"
              >
                <div className="aspect-[4/3] bg-surface-subtle overflow-hidden border-b border-outline">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-headline text-headline-sm text-primary group-hover:text-secondary transition-colors mb-1.5">
                      {category.name}
                    </h3>
                    <p className="font-body text-body-md text-on-surface-muted">
                      {category.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-label text-label-lg text-accent">
                    Browse Products{" "}
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-12 sm:py-16 bg-surface-subtle border-y border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                In-Demand Stock
              </span>
              <h2 className="font-headline text-headline-lg text-primary">
                Featured Industrial &amp; Marine Products
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-secondary hover:text-primary shrink-0"
            >
              <span>Browse All Products</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 items-stretch">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* About & Why Choose Us */}
      <section id="services" className="py-12 sm:py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-16">
            <div className="lg:col-span-6 flex flex-col gap-4">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                About {SITE_CONTACT.name}
              </span>
              <h2 className="font-headline text-headline-lg text-primary text-balance">
                A Reliable Partner for Industrial and Marine Supplies.
              </h2>
              <p className="font-body text-body-lg text-on-surface-muted text-pretty">
                C.A CHRIST NIG. LIMITED is a wholly indigenous Nigerian company, registered and
                managed by a competent workforce. We are dealers, sellers and suppliers of safety
                and marine wear, building materials, welding equipment, oil tools and general
                industrial materials.
              </p>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                With the necessary experience, resources and manpower, we are committed to meeting
                our customers&apos; supply requirements through quality products, competitive pricing
                and dependable service.
              </p>
              <div className="pt-2">
                <Link
                  href="/about"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-sm border border-primary text-primary bg-surface font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change"
                >
                  <span>Learn More About Us</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="aspect-[16/10] rounded-md overflow-hidden border border-outline bg-surface-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={IMG.about}
                  alt="C.A CHRIST NIG. LIMITED marine and safety inspection team"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-outline pt-12">
            <div className="mb-8">
              <span className="font-label text-label-sm text-secondary uppercase tracking-wider">
                Why Choose Us
              </span>
              <h2 className="font-headline text-headline-md text-primary mt-1">
                Built for Corporate &amp; Offshore Procurement
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
              {BENEFITS.map((benefit, idx) => (
                <div
                  key={benefit.title}
                  className={
                    idx === 4
                      ? "bg-surface-subtle border border-outline rounded-md p-5 flex flex-col gap-2 sm:col-span-2 lg:col-span-1"
                      : "bg-surface-subtle border border-outline rounded-md p-5 flex flex-col gap-2"
                  }
                >
                  <span
                    className="material-symbols-outlined text-accent text-headline-md"
                    aria-hidden="true"
                  >
                    {benefit.icon}
                  </span>
                  <h3 className="font-headline text-title-md text-primary">{benefit.title}</h3>
                  <p className="font-body text-body-md text-on-surface-muted">{benefit.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Mission, Vision & Safety */}
      <section className="py-12 sm:py-16 bg-surface-dark text-on-surface-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-primary border border-outline-strong/30 rounded-md p-6 sm:p-8 flex flex-col gap-3">
              <span className="font-label text-label-sm bg-accent text-on-accent px-2.5 py-1 rounded-sm self-start uppercase tracking-wider">
                Our Mission
              </span>
              <h3 className="font-headline text-headline-md text-on-primary">
                Engineering Value &amp; Technical Excellence
              </h3>
              <p className="font-body text-body-lg text-on-surface-dark-muted text-pretty">
                &quot;Our mission is to provide elevated value services to customers through a
                commitment to innovative engineering and the best combination of technical
                resources for the benefit of society.&quot;
              </p>
            </div>
            <div className="bg-primary border border-outline-strong/30 rounded-md p-6 sm:p-8 flex flex-col gap-3">
              <span className="font-label text-label-sm bg-accent text-on-accent px-2.5 py-1 rounded-sm self-start uppercase tracking-wider">
                Our Vision
              </span>
              <h3 className="font-headline text-headline-md text-on-primary">
                Integrity, Efficiency &amp; Quality Control
              </h3>
              <p className="font-body text-body-lg text-on-surface-dark-muted text-pretty">
                &quot;To build a reliable, customer-oriented company founded on honesty, integrity
                and efficiency, ensuring quality assurance, quality control and client
                satisfaction.&quot;
              </p>
            </div>
          </div>

          <div className="bg-surface text-on-surface rounded-md p-6 sm:p-10 border-t-4 border-accent">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 flex flex-col gap-4">
                <div className="inline-flex items-center gap-2 text-accent">
                  <span
                    className="material-symbols-outlined text-headline-md"
                    aria-hidden="true"
                  >
                    health_and_safety
                  </span>
                  <span className="font-label text-label-sm uppercase tracking-wider">
                    Safety Standards &amp; Compliance
                  </span>
                </div>
                <h2 className="font-headline text-headline-lg text-primary">
                  Your Safety Is Our Priority.
                </h2>
                <p className="font-body text-body-lg text-on-surface-muted text-pretty">
                  Establishing clear safety policies and work procedures is fundamental to
                  operational excellence in any industry. At C.A CHRIST NIG. LIMITED, we recognize
                  that documented safety standards, employee training, and certified equipment
                  protect both your workforce and your business.
                </p>
                <p className="font-body text-body-md text-on-surface-muted text-pretty">
                  As your trusted partner in safety solutions, we provide the essential marine
                  safety equipment, protective wear, and certified rigging gear that enable you to
                  demonstrate your commitment to worker safety alongside production and quality.
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col gap-3 bg-surface-subtle p-6 rounded-md border border-outline">
                {[
                  "Documented Safety Policies",
                  "Certified Protective Gear",
                  "Workplace Compliance Support",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <span
                      className="material-symbols-outlined text-secondary text-title-md"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span className="font-label text-label-lg text-primary">{item}</span>
                  </div>
                ))}
                <Link
                  href="/about"
                  className="mt-2 inline-flex items-center justify-center px-4 py-2.5 rounded-sm bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
                >
                  Read Our Safety Policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 sm:py-16 bg-primary-container border-t border-outline">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center gap-5">
          <h2 className="font-headline text-headline-lg text-primary text-balance">
            Looking for Reliable Industrial and Marine Supplies?
          </h2>
          <p className="font-body text-body-lg text-on-surface-muted text-pretty max-w-2xl">
            Contact our team for product enquiries, bulk orders and quotations.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <a
              href={whatsAppLink(
                `Hello ${SITE_CONTACT.name}, I would like to request a quotation for industrial and marine supplies.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-sm bg-whatsapp text-on-whatsapp font-label text-label-lg hover:bg-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chat
              </span>
              <span>Request a Quote on WhatsApp</span>
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-sm bg-primary text-on-primary font-label text-label-lg hover:bg-secondary transition-colors duration-state-change"
            >
              Contact Our Team
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
