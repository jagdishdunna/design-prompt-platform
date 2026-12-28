import Link from "next/link";
import { redirect } from "next/navigation";
import { listUserCollections, listUserSavedDesigns } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentPublicUser();
  if (!user) redirect("/login");

  const saved = listUserSavedDesigns(user.id);
  const collections = listUserCollections(user.id);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome, {user.display_name}</h1>
          <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
            {user.email} · Plan: {user.plan_tier}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/saved" className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium">
            Saved ({saved.length})
          </Link>
          <Link href="/dashboard/collections" className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium">
            Collections ({collections.length})
          </Link>
          <Link href="/dashboard/settings" className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium">
            Settings
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Saved Designs</p>
          <p className="mt-2 font-mono text-3xl font-semibold">{saved.length}</p>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Collections</p>
          <p className="mt-2 font-mono text-3xl font-semibold">{collections.length}</p>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Active Tier</p>
          <p className="mt-2 font-mono text-3xl font-semibold">{user.plan_tier}</p>
        </div>
      </div>
    </div>
  );
}
