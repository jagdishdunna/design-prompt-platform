import type { Metadata } from "next";
import Link from "next/link";
import {
  LayoutDashboard,
  ScanSearch,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "@dpp/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "Studio Admin — AI Design Inspiration & Prompt Platform",
  description: "Internal AI Content Production & Website Extractor Studio",
  robots: { index: false, follow: false },
};

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/extractor", label: "Website Extractor", icon: ScanSearch },
] as const;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=document.querySelector('meta[name="color-scheme"]');var s=localStorage.getItem('color-scheme');if(m&&(s==='light'||s==='dark')){m.content=s;}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <div className="flex min-h-screen flex-col lg:flex-row">
          <aside className="w-full shrink-0 border-b border-[var(--border)] bg-[var(--surface)] lg:w-64 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Studio Engine</span>
              </Link>
            </div>

            <nav aria-label="Admin modules" className="p-3">
              <ul className="flex gap-1 overflow-x-auto lg:flex-col">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.href} className="shrink-0">
                      <Link
                        href={item.href}
                        className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6 py-3">
              <p className="text-xs text-[var(--text-secondary)]">Admin Studio</p>
              <ThemeToggle />
            </header>

            <main id="main-content" tabIndex={-1} className="flex-1 p-6 lg:p-8">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
