import { listUserSavedDesigns, queryPublishedDesigns, type DesignFilterQuery } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";
import { ExploreClient } from "./ExploreClient";

export async function ScopeGalleryPage({
  title,
  subtitle,
  filter,
  initialScope = "all",
  initialCategory = "all",
}: {
  title: string;
  subtitle: string;
  filter: DesignFilterQuery;
  initialScope?: string;
  initialCategory?: string;
}) {
  const designs = queryPublishedDesigns(filter);
  const user = await getCurrentPublicUser();
  const saved = user ? (listUserSavedDesigns(user.id) as Array<{ id: string }>).map((d) => d.id) : [];

  return (
    <ExploreClient
      initialDesigns={designs}
      initialSavedIds={saved}
      initialScope={initialScope}
      initialCategory={initialCategory}
      title={title}
      subtitle={subtitle}
    />
  );
}
