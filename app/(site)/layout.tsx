import type { Metadata } from "next";
import "@/app/marketing.css";
import { SiteChrome } from "@/components/site/SiteChrome";

export const metadata: Metadata = {
  title: {
    default: "C.A CHRIST NIG. LIMITED — Marine, Oil & Gas Industrial Supplies",
    template: "%s — C.A CHRIST NIG. LIMITED",
  },
  description:
    "C.A CHRIST NIG. LIMITED is a Port Harcourt based supplier of marine ropes, mooring equipment, safety wear, oilfield tools, welding equipment and industrial materials across Nigeria.",
  robots: { index: true, follow: true },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}
