"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SettingsClient({
  email,
  displayName,
  initialTier,
}: {
  email: string;
  displayName: string;
  initialTier: "FREE" | "PRO";
}) {
  const router = useRouter();
  const [tier, setTier] = useState<"FREE" | "PRO">(initialTier);
  const [status, setStatus] = useState<string | null>(null);

  async function handlePlanSwitch(nextTier: "FREE" | "PRO") {
    const res = await fetch("/api/auth/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planTier: nextTier }),
    });
    if (res.ok) {
      setTier(nextTier);
      setStatus(`Plan updated to ${nextTier}.`);
      router.refresh();
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold">Profile</h2>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">Name: {displayName}</p>
        <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">Email: {email}</p>
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold">Subscription Tier (Demo Switcher)</h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Current tier: <strong className="font-mono">{tier}</strong>
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => handlePlanSwitch("FREE")}
            className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium"
          >
            Set Free
          </button>
          <button
            type="button"
            onClick={() => handlePlanSwitch("PRO")}
            className="rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--surface)]"
          >
            Set Pro
          </button>
        </div>
        {status ? <p role="status" className="mt-3 text-xs text-emerald-600">{status}</p> : null}
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="rounded-md border border-rose-500/40 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-500/10"
      >
        Sign out
      </button>
    </div>
  );
}
