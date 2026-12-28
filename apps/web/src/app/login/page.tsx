"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function loginWith(targetEmail: string, targetPassword: string) {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const json = (await res.json()) as { error?: { message: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Sign in failed.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        Access saved designs, collections, and Pro 17-section prompts.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loginWith(email, password);
        }}
        className="mt-6 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div>
          <label htmlFor="login-email" className="block text-xs font-medium">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-xs font-medium">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          />
        </div>
        {error ? <p role="alert" className="text-xs text-rose-600">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--surface)]"
        >
          Sign in
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
        <p className="text-xs font-semibold">Demonstration Accounts (Local Dev Only)</p>
        <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
          Test server-side Free vs Pro prompt gating immediately:
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void loginWith("free@demo.local", "")}
            className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg)]"
          >
            Demo Free User
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void loginWith("pro@demo.local", "")}
            className="rounded-md bg-[var(--text-primary)] px-3 py-2 text-xs font-medium text-[var(--surface)]"
          >
            Demo Pro User
          </button>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-[var(--text-secondary)]">
        New here? <Link href="/register" className="underline">Create an account</Link>
      </p>
    </div>
  );
}
