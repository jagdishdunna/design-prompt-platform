import type { Metadata } from "next";
import { ScopeGalleryPage } from "@/components/ScopeGalleryPage";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = slug.replace(/-/g, " ");
  return {
    title: `${label} Design Inspiration & AI Prompts`,
    description: `Curated ${label} design patterns, interactive previews, and ready-to-copy AI prompts.`,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const label = slug.replace(/-/g, " ");
  return (
    <ScopeGalleryPage
      title={`${label.charAt(0).toUpperCase() + label.slice(1)} Designs`}
      subtitle={`Curated ${label} inspiration paired with verified AI implementation prompts.`}
      filter={{ category: slug }}
      initialCategory={slug}
    />
  );
}
