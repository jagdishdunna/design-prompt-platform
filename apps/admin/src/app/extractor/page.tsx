import { listSources } from "@dpp/db";
import { ExtractorWorkbench } from "@/components/ExtractorWorkbench";

export const dynamic = "force-dynamic";

export default function ExtractorPage() {
  const sources = listSources() as Array<{ id: string; name: string }>;
  return <ExtractorWorkbench sources={sources} />;
}
