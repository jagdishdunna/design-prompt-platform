"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Scheme = "light dark" | "light" | "dark";

export function ThemeToggle() {
  const [scheme, setScheme] = useState<Scheme>("light dark");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("color-scheme");
      if (saved === "light" || saved === "dark") {
        setScheme(saved);
      }
    } catch {
      // ignore storage blocked
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const next = e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark";
        setScheme(next);
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute("content", next);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function applyScheme(next: Scheme) {
    setScheme(next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", next);
    try {
      if (next === "light dark") {
        localStorage.removeItem("color-scheme");
      } else {
        localStorage.setItem("color-scheme", next);
      }
    } catch {
      // ignore storage blocked
    }
  }

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs"
    >
      <button
        type="button"
        onClick={() => applyScheme("light")}
        aria-pressed={scheme === "light"}
        className={`inline-flex items-center gap-1 rounded px-2 py-1 transition-colors ${
          scheme === "light"
            ? "bg-[var(--text-primary)] text-[var(--surface)]"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Light</span>
      </button>
      <button
        type="button"
        onClick={() => applyScheme("dark")}
        aria-pressed={scheme === "dark"}
        className={`inline-flex items-center gap-1 rounded px-2 py-1 transition-colors ${
          scheme === "dark"
            ? "bg-[var(--text-primary)] text-[var(--surface)]"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Dark</span>
      </button>
      <button
        type="button"
        onClick={() => applyScheme("light dark")}
        aria-pressed={scheme === "light dark"}
        className={`inline-flex items-center gap-1 rounded px-2 py-1 transition-colors ${
          scheme === "light dark"
            ? "bg-[var(--text-primary)] text-[var(--surface)]"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">System</span>
      </button>
    </div>
  );
}
