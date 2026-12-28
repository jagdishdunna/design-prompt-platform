import { redirect } from "next/navigation";
import { listUserSavedDesigns } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";
import { DesignCard, type DesignCardData } from "@/components/DesignCard";

export const dynamic = "force-dynamic";

export default async function DashboardSavedPage() {
  const user = await getCurrentPublicUser();
  if (!user) redirect("/login");

  const saved = listUserSavedDesigns(user.id) as unknown as DesignCardData[];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Saved Designs</h1>
      {saved.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">No saved designs yet. Explore the gallery to save inspirations.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {saved.map((d) => (
            <DesignCard key={d.id} design={d} isSaved />
          ))}
        </div>
      )}
    </div>
  );
}
