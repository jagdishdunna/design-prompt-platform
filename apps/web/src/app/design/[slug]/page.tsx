import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getGatedDesignPrompts,
  getPublishedDesignBySlug,
  getRelatedDesigns,
  listUserCollections,
  listUserSavedDesigns,
  recordDesignView,
} from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";
import { DesignDetailClient } from "@/components/DesignDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const design = getPublishedDesignBySlug(slug);
  if (!design) return { title: "Design Not Found" };
  return {
    title: `${design.title} — AI Design Prompt & Preview`,
    description: design.short_description,
    alternates: { canonical: `/design/${design.slug}` },
    openGraph: {
      title: design.title,
      description: design.short_description,
      type: "article",
    },
  };
}

export default async function DesignDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const design = getPublishedDesignBySlug(slug);
  if (!design) notFound();

  recordDesignView(design.id);
  const user = await getCurrentPublicUser();
  const planTier = user?.plan_tier ?? "FREE";
  const prompts = getGatedDesignPrompts(design.id, planTier) ?? [];
  const related = getRelatedDesigns(design, 4);

  const savedIds = user
    ? new Set((listUserSavedDesigns(user.id) as Array<{ id: string }>).map((d) => d.id))
    : new Set<string>();
  const userCollections = user
    ? (listUserCollections(user.id) as unknown as Array<{ id: string; name: string }>).map((c) => ({
        id: c.id,
        name: c.name,
      }))
    : [];

  return (
    <DesignDetailClient
      design={design}
      prompts={prompts}
      related={related}
      initialSaved={savedIds.has(design.id)}
      userCollections={userCollections}
      isAuthenticated={Boolean(user)}
    />
  );
}
