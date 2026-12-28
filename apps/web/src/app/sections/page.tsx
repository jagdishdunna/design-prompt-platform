import type { Metadata } from "next";
import { ScopeGalleryPage } from "@/components/ScopeGalleryPage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Website Section Inspiration & AI Prompts",
  description: "Hero sections, bento grids, pricing tables, statistics, and testimonial layouts with detailed prompts.",
};

export default function SectionsPage() {
  return (
    <ScopeGalleryPage
      title="Website Sections"
      subtitle="High-craft heroes, bento grids, pricing tiers, and KPI bands ready to drop into your app."
      filter={{ scope: "section" }}
      initialScope="section"
    />
  );
}
