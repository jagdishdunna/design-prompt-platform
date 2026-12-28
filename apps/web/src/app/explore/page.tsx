import type { Metadata } from "next";
import { listUserSavedDesigns, queryPublishedDesigns } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";
import { ExploreClient } from "@/components/ExploreClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore Design Inspiration",
  description: "Filter websites, sections, animations, UI components, and backgrounds with ready-to-copy AI prompts.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; scope?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const designs = queryPublishedDesigns({
    q: sp.q,
    scope: sp.scope,
    category: sp.category,
    sort: (sp.sort as never) ?? "featured",
  });
  const user = await getCurrentPublicUser();
  const saved = user ? (listUserSavedDesigns(user.id) as Array<{ id: string }>).map((d) => d.id) : [];

  return (
    <ExploreClient
      initialDesigns={designs}
      initialSavedIds={saved}
      initialQuery={sp.q ?? ""}
      initialScope={sp.scope ?? "all"}
      initialCategory={sp.category ?? "all"}
    />
  );
}
