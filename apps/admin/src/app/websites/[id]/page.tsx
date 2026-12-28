import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getWebsiteInspectorData } from "@dpp/db";
import type { InspectorPayload } from "@/components/WebsiteInspector";
import { WebsiteDetailClient } from "@/components/WebsiteDetailClient";

export const dynamic = "force-dynamic";

export default async function WebsiteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = getWebsiteInspectorData(id) as InspectorPayload | null;
  if (!data) notFound();

  return (
    <div className="space-y-4">
      <Link
        href="/websites"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Discovered Websites
      </Link>
      <WebsiteDetailClient initialData={data} />
    </div>
  );
}
