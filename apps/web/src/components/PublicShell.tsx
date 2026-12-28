"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, Search, Sparkles, X } from "lucide-react";
import { ThemeToggle } from "@dpp/ui";

export interface PublicUserInfo {
  id: string;
  email: string;
  display_name: string;
  plan_tier: "FREE" | "PRO";
}

const PRIMARY_LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/websites", label: "Websites" },
  { href: "/sections", label: "Sections" },
  { href: "/animations", label: "Animations" },
  { href: "/components", label: "Components" },
  { href: "/pricing", label: "Pricing" },
] as const;

export function PublicShell({
  user,
  children,
}: {
  user: PublicUserInfo | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  // Fullscreen preview & isolated iframe routes must NOT show site navigation chrome
  if (pathname.startsWith("/preview/") || pathname.startsWith("/preview-frame/")) {
    return <>{children}</>;
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : "/explore");
    setMobileOpen(false);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>PromptCanvas</span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
              {PRIMARY_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--surface-muted)] text-[var(--text-primary)] underline underline-offset-4"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <search className="hidden md:block">
              <form onSubmit={handleSearch} className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search designs and prompts"
                  placeholder="Search styles, sections, tools..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-56 rounded-md border border-[var(--border)] bg-[var(--bg)] py-1.5 pl-8 pr-3 text-xs placeholder:text-[var(--text-secondary)]"
                />
              </form>
            </search>

            <ThemeToggle />

            {user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/dashboard"
                  className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
                >
                  Dashboard ({user.plan_tier})
                </Link>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--surface)]"
                >
                  Get started
                </Link>
              </div>
            )}

            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex items-center justify-center rounded-md border border-[var(--border)] p-1.5 lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 lg:hidden"
          >
            <form onSubmit={handleSearch} className="mb-3">
              <input
                type="search"
                aria-label="Search designs"
                placeholder="Search designs..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </form>
            <ul className="space-y-1 text-sm">
              {PRIMARY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className="block rounded-md px-3 py-2 hover:bg-[var(--surface-muted)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="border-t border-[var(--border)] pt-2">
                {user ? (
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-md px-3 py-2 font-medium"
                  >
                    Dashboard ({user.plan_tier})
                  </Link>
                ) : (
                  <div className="flex gap-2 pt-1">
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-md border border-[var(--border)] px-3 py-2 text-center text-xs font-medium"
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-md bg-[var(--text-primary)] px-3 py-2 text-center text-xs font-medium text-[var(--surface)]"
                    >
                      Get started
                    </Link>
                  </div>
                )}
              </li>
            </ul>
          </nav>
        ) : null}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              PromptCanvas
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Find inspiration. Copy the prompt. Build with AI. Original design implementations and verified prompts—never a site cloner.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <h2 className="font-semibold">Discover</h2>
            <ul className="space-y-1.5 text-[var(--text-secondary)]">
              <li><Link href="/explore" className="hover:text-[var(--text-primary)]">Explore all</Link></li>
              <li><Link href="/websites" className="hover:text-[var(--text-primary)]">Websites</Link></li>
              <li><Link href="/sections" className="hover:text-[var(--text-primary)]">Sections</Link></li>
              <li><Link href="/animations" className="hover:text-[var(--text-primary)]">Animations</Link></li>
              <li><Link href="/components" className="hover:text-[var(--text-primary)]">Components</Link></li>
              <li><Link href="/backgrounds" className="hover:text-[var(--text-primary)]">Backgrounds</Link></li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <h2 className="font-semibold">Browse Taxonomy</h2>
            <ul className="space-y-1.5 text-[var(--text-secondary)]">
              <li><Link href="/typography" className="hover:text-[var(--text-primary)]">Typography</Link></li>
              <li><Link href="/styles" className="hover:text-[var(--text-primary)]">Design Styles</Link></li>
              <li><Link href="/industries" className="hover:text-[var(--text-primary)]">Industries</Link></li>
              <li><Link href="/collections" className="hover:text-[var(--text-primary)]">Collections</Link></li>
              <li><Link href="/submit" className="hover:text-[var(--text-primary)]">Submit Inspiration</Link></li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <h2 className="font-semibold">Platform & Legal</h2>
            <ul className="space-y-1.5 text-[var(--text-secondary)]">
              <li><Link href="/about" className="hover:text-[var(--text-primary)]">About & Methodology</Link></li>
              <li><Link href="/pricing" className="hover:text-[var(--text-primary)]">Pricing</Link></li>
              <li><Link href="/licensing" className="hover:text-[var(--text-primary)]">Licensing & Attribution</Link></li>
              <li><Link href="/privacy" className="hover:text-[var(--text-primary)]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[var(--text-primary)]">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--border)] px-4 py-4 text-center text-[11px] text-[var(--text-secondary)]">
          All public previews are original React/TypeScript implementations. Supported AI tool names are shown for prompt compatibility only and do not imply official partnerships.
        </div>
      </footer>
    </div>
  );
}
