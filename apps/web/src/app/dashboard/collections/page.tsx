import { redirect } from "next/navigation";
import { listUserCollections } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";
import { CollectionsClient } from "@/components/CollectionsClient";

export const dynamic = "force-dynamic";

export default async function DashboardCollectionsPage() {
  const user = await getCurrentPublicUser();
  if (!user) redirect("/login");

  const collections = listUserCollections(user.id) as unknown as Array<{
    id: string;
    name: string;
    description: string;
    items: Array<{ id: string; slug: string; title: string }>;
  }>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">My Collections</h1>
      <CollectionsClient initialCollections={collections} />
    </div>
  );
}
