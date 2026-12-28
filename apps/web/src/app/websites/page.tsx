import type { Metadata } from "next";
import { ScopeGalleryPage } from "@/components/ScopeGalleryPage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Website Design Inspiration & AI Prompts",
  description: "Full website architectures, SaaS landing pages, portfolios, and editorial layouts with AI implementation prompts.",
};

export default function WebsitesPage() {
  return (
    <ScopeGalleryPage
      title="Website Design Inspiration"
      subtitle="Complete multi-section SaaS, portfolio, and agency concepts ready to build with AI."
      filter={{ scope: "website" }}
      initialScope="website"
    />
  );
}
