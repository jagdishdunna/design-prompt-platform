import { listJobs } from "@dpp/db";
import { QueueClient, type JobItem } from "@/components/QueueClient";

export const dynamic = "force-dynamic";

export default function QueuePage() {
  const jobs = listJobs(100) as unknown as JobItem[];
  return <QueueClient initialJobs={jobs} />;
}
