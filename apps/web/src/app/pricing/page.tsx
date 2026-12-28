import Link from "next/link";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { getCurrentPublicUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Plans & Pricing",
  description: "Free and Pro access tiers for browsing interactive previews, saving collections, and unlocking 17-section developer prompts.",
};

export default async function PricingPage() {
  const user = await getCurrentPublicUser();

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Simple access for builders & teams
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          Browse public designs and interactive previews for free. Upgrade to Pro for full 17-section Developer prompts, advanced animation prompts, and unlimited collections. Pricing tiers are configurable in platform settings.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div>
            <h2 className="text-lg font-semibold">Free</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              For exploring visual inspiration and quick prototyping.
            </p>
            <p className="mt-4 font-mono text-2xl font-semibold">Free Forever</p>
            <ul className="mt-6 space-y-2.5 text-xs">
              {[
                "Browse all published designs",
                "Interactive Desktop, Tablet & Mobile previews",
                "Access selected Free Quick prompts",
                "Save up to 5 designs & 2 collections",
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link
            href={user ? "/explore" : "/register"}
            className="mt-8 block rounded-md border border-[var(--border)] px-4 py-2 text-center text-xs font-medium hover:bg-[var(--surface-muted)]"
          >
            {user ? "Browse Free Prompts" : "Create Free Account"}
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--text-primary)] bg-[var(--surface)] p-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Pro</h2>
              <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px]">
                FULL ACCESS
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              For frontend engineers, vibe coders, and design teams.
            </p>
            <p className="mt-4 font-mono text-2xl font-semibold">Configurable Tier</p>
            <ul className="mt-6 space-y-2.5 text-xs">
              {[
                "Access all server-gated Detailed & Developer 17-section prompts",
                "Access advanced motion & 3D animation prompts",
                "Unlimited saved designs & collections",
                "Access verified tool-specific prompt variants",
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link
            href={user ? "/dashboard/settings" : "/login"}
            className="mt-8 block rounded-md bg-[var(--text-primary)] px-4 py-2 text-center text-xs font-medium text-[var(--surface)]"
          >
            {user ? `Manage Plan (Current: ${user.plan_tier})` : "Sign in / Try Pro Demo"}
          </Link>
        </div>
      </div>
    </div>
  );
}
