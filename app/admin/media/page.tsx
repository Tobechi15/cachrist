import type { Metadata } from "next";
import { MediaClient } from "@/components/MediaClient";
import { getMediaWithUsage } from "@/lib/data";

export const metadata: Metadata = { title: "Media Library" };
export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const items = await getMediaWithUsage();
  return <MediaClient items={items} />;
}
