"use client";

import Link from "next/link";
import { useState } from "react";
import { Trash2 } from "lucide-react";

interface CollectionItem {
  id: string;
  name: string;
  description: string;
  items: Array<{ id: string; slug: string; title: string }>;
}

export function CollectionsClient({ initialCollections }: { initialCollections: CollectionItem[] }) {
  const [collections, setCollections] = useState(initialCollections);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/collections");
    if (res.ok) {
      const json = (await res.json()) as { collections: CollectionItem[] };
      setCollections(json.collections);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    const json = (await res.json()) as { error?: { message: string } };
    if (!res.ok) {
      setError(json.error?.message ?? "Failed to create collection.");
      return;
    }
    setName("");
    setDescription("");
    await refresh();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/collections/${id}`, { method: "DELETE" });
    await refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-4">
        <input
          type="text"
          required
          placeholder="Collection name"
          aria-label="Collection name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Description (optional)"
          aria-label="Collection description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm sm:col-span-2"
        />
        <button
          type="submit"
          className="rounded bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--surface)]"
        >
          Create Collection
        </button>
      </form>

      {error ? <p role="alert" className="text-xs text-rose-600">{error}</p> : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {collections.map((c) => (
          <div key={c.id} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">{c.name}</h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{c.description || "No description"}</p>
              </div>
              <button
                type="button"
                aria-label={`Delete ${c.name}`}
                onClick={() => handleDelete(c.id)}
                className="rounded border border-[var(--border)] p-1.5 text-rose-600 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <ul className="mt-4 space-y-1.5 text-xs">
              {c.items.length === 0 ? (
                <li className="text-[var(--text-secondary)]">Empty collection — add designs from any detail page.</li>
              ) : (
                c.items.map((item) => (
                  <li key={item.id}>
                    <Link href={`/design/${item.slug}`} className="underline">
                      {item.title}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
