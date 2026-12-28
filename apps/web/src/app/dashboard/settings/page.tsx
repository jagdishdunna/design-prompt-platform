import { redirect } from "next/navigation";
import { getCurrentPublicUser } from "@/lib/session";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function DashboardSettingsPage() {
  const user = await getCurrentPublicUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Account Settings</h1>
      <SettingsClient
        email={user.email}
        displayName={user.display_name}
        initialTier={user.plan_tier}
      />
    </div>
  );
}
