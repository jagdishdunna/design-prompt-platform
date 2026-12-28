import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getGatedDesignPrompts, getPublishedDesignBySlug } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";
import { FullscreenPreviewClient } from "@/components/FullscreenPreviewClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Fullscreen Preview",
  robots: { index: false, follow: false },
};

export default async function FullscreenPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const design = getPublishedDesignBySlug(slug);
  if (!design) notFound();

  if (design.source_url) {
    redirect(design.source_url);
  }

  const user = await getCurrentPublicUser();
  const prompts = getGatedDesignPrompts(design.id, user?.plan_tier ?? "FREE") ?? [];
  const unlockedQuick = prompts.find((p) => !p.locked);

  return (
    <FullscreenPreviewClient
      designId={design.id}
      slug={design.slug}
      title={design.title}
      freePromptMarkdown={unlockedQuick?.renderedMarkdown ?? null}
    />
  );
}
