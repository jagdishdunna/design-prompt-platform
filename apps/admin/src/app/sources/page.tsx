import { listSources } from "@dpp/db";
import { SourcesClient, type SourceRow } from "@/components/SourcesClient";

export const dynamic = "force-dynamic";

export default function SourcesPage() {
  const sources = listSources() as unknown as SourceRow[];
  return <SourcesClient initialSources={sources} />;
}
