import { AVAILABILITY_LABELS, MEDIA_TYPE_LABELS } from "@/lib/format";
import type { Availability, EnquiryStatus, MediaType, Product, ProductStatus } from "@/lib/types";

const ENQUIRY_CLASS: Record<EnquiryStatus, string> = {
  New: "badge-red",
  Contacted: "badge-amber",
  Quoted: "badge-blue",
  Completed: "badge-green",
  Cancelled: "badge-gray",
};

export function EnquiryStatusBadge({ status }: { status: EnquiryStatus }) {
  return <span className={`badge ${ENQUIRY_CLASS[status] ?? "badge-gray"}`}>{status}</span>;
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return (
    <span className={`badge ${status === "published" ? "badge-green" : "badge-gray"}`}>
      {status === "published" ? "Published" : "Draft"}
    </span>
  );
}

export function PricingBadge({ type }: { type: Product["priceType"] }) {
  return (
    <span className={`badge ${type === "fixed" ? "badge-blue" : "badge-red"}`}>
      {type === "fixed" ? "Fixed Price" : "Request Price"}
    </span>
  );
}

export function AvailabilityBadge({ availability }: { availability: Availability }) {
  const tone =
    availability === "in_stock"
      ? "badge-green"
      : availability === "low_stock"
        ? "badge-amber"
        : availability === "out_of_stock"
          ? "badge-gray"
          : "badge-teal";
  return <span className={`badge ${tone}`}>{AVAILABILITY_LABELS[availability]}</span>;
}

export function MediaTypeBadge({ type }: { type: MediaType }) {
  return <span className="badge badge-navy">{MEDIA_TYPE_LABELS[type]}</span>;
}
