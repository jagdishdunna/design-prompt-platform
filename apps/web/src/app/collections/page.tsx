import Link from "next/link";
import type { Metadata } from "next";
import { queryPublishedDesigns } from "@dpp/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Curated Collections" };

const CURATED_COLLECTIONS = [
  {
    title: "Dark Developer SaaS Kit",
    desc: "High-contrast dark hero, command palette modal, and hairline grid backdrop.",
    href: "/explore?theme=dark",
  },
  {
    title: "Editorial & Portfolio Craft",
    desc: "Warm paper surfaces, serif typography, and restrained layout rhythm.",
    href: "/explore?style=editorial",
  },
  {
    title: "Free Starter Prompt Library",
    desc: "Immediately copyable Quick prompts for rapid prototyping.",
    href: "/explore?tier=FREE",
  },
] as const;

export default function CollectionsPage() {
  const count = queryPublishedDesigns({}).length;
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Curated Collections</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Themed inspiration bundles across {count} verified implementations, or manage your own in Dashboard.
          </p>
        </div>
        <Link
          href="/dashboard/collections"
          className="rounded-md bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--surface)]"
        >
          Manage My Collections
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        {CURATED_COLLECTIONS.map((c) => (
          <Link
            key={c.title}
            href={c.href}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 hover:border-[var(--text-primary)]"
          >
            <h2 className="text-base font-semibold">{c.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{c.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
