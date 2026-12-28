import Link from "next/link";
import { ArrowRight, Copy, Layers, Sparkles } from "lucide-react";
import { queryPublishedDesigns } from "@dpp/db";
import { DesignCard } from "@/components/DesignCard";
import { HeroShader } from "@/components/HeroShader";

export const dynamic = "force-dynamic";

const CATEGORY_CARDS = [
  { slug: "websites", label: "Full Websites", desc: "Complete SaaS, portfolio & agency architectures", href: "/websites" },
  { slug: "sections", label: "Website Sections", desc: "Heroes, bento grids, pricing & KPI bands", href: "/sections" },
  { slug: "animations", label: "Animations", desc: "Scroll reveals, marquees & kinetic motion", href: "/animations" },
  { slug: "components", label: "UI Components", desc: "Command palettes, accordions & interactive controls", href: "/components" },
  { slug: "backgrounds", label: "Backgrounds", desc: "Hairline grids, mesh gradients & ambient surfaces", href: "/backgrounds" },
  { slug: "styles", label: "Design Styles", desc: "Minimal, editorial, brutalist & dark systems", href: "/styles" },
] as const;

const AI_TOOLS = [
  "Claude Code",
  "ChatGPT & Codex",
  "Cursor",
  "Lovable",
  "Bolt",
  "v0",
] as const;

export default function HomePage() {
  const featured = queryPublishedDesigns({ sort: "featured", limit: 4 });
  const latest = queryPublishedDesigns({ sort: "latest", limit: 4 });
  const popular = queryPublishedDesigns({ sort: "popular", limit: 4 });

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]">
        <HeroShader />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-3xl space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 px-3 py-1 font-mono text-xs text-[var(--text-secondary)] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Find inspiration. Copy the prompt. Build with AI.
            </p>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl leading-[1.06]">
              Great design starts with inspiration.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Discover exceptional website designs, inspect interactive previews across every viewport, and copy detailed 17-section AI prompts to bring your ideas to life.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 rounded-md bg-[var(--text-primary)] px-5 py-2.5 text-sm font-medium text-[var(--surface)]"
              >
                Explore designs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)]/80 px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] backdrop-blur-sm hover:bg-[var(--surface-muted)]"
              >
                How it works
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Designs */}
      <section aria-labelledby="featured-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="featured-heading" className="text-xl font-semibold tracking-tight">
              Featured Designs
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Curated original implementations scoring 85+ on visual quality and prompt reproducibility.
            </p>
          </div>
          <Link href="/explore?sort=featured" className="text-xs font-medium underline">
            View all
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {featured.map((d) => (
            <DesignCard key={d.id} design={d} />
          ))}
        </div>
      </section>

      {/* Browse by Category */}
      <section aria-labelledby="categories-heading" className="border-y border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 id="categories-heading" className="text-xl font-semibold tracking-tight">
            Browse by Category
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_CARDS.map((cat) => (
              <Link
                key={cat.slug}
                href={cat.href}
                className="group rounded-lg border border-[var(--border)] bg-[var(--bg)] p-5 transition-colors hover:border-[var(--text-primary)]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{cat.label}</h3>
                  <ArrowRight className="h-4 w-4 text-[var(--text-secondary)] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{cat.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Designs */}
      <section aria-labelledby="latest-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex items-center justify-between">
          <h2 id="latest-heading" className="text-xl font-semibold tracking-tight">
            Latest Designs
          </h2>
          <Link href="/explore?sort=latest" className="text-xs font-medium underline">
            Explore latest
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {latest.map((d) => (
            <DesignCard key={d.id} design={d} />
          ))}
        </div>
      </section>

      {/* Popular Designs */}
      <section aria-labelledby="popular-heading" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex items-center justify-between">
          <h2 id="popular-heading" className="text-xl font-semibold tracking-tight">
            Popular Designs
          </h2>
          <Link href="/explore?sort=popular" className="text-xs font-medium underline">
            Explore popular
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {popular.map((d) => (
            <DesignCard key={d.id} design={d} />
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" aria-labelledby="how-heading" className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 id="how-heading" className="text-xl font-semibold tracking-tight">
            How It Works
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: Layers,
                step: "01. Discover",
                desc: "Browse curated website concepts, sections, animations, and components with interactive Desktop, Tablet, and Mobile previews.",
              },
              {
                icon: Copy,
                step: "02. Copy",
                desc: "Select Quick, Detailed, or Developer prompt formats complete with exact typography, palette tokens, spacing, and negative guardrails.",
              },
              {
                icon: Sparkles,
                step: "03. Build",
                desc: "Paste into your preferred AI development environment and customize the clean React/Next.js output for your own product.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-6">
                  <Icon className="h-5 w-5 text-[var(--text-primary)]" aria-hidden="true" />
                  <h3 className="mt-4 text-base font-semibold">{item.step}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{item.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Supported Tools */}
          <div className="mt-12 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold">Compatible AI Development Environments</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Universal 17-section prompts work across leading AI coding tools. Compatibility badges only show Verified where tested.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {AI_TOOLS.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
