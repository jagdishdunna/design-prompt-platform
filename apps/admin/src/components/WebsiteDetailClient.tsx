"use client";

import { useState } from "react";
import { WebsiteInspector, type InspectorPayload } from "./WebsiteInspector";

export function WebsiteDetailClient({ initialData }: { initialData: InspectorPayload }) {
  const [data, setData] = useState(initialData);

  async function refresh() {
    const res = await fetch(`/api/admin/websites/${data.website.id}`);
    if (res.ok) {
      setData((await res.json()) as InspectorPayload);
    }
  }

  return <WebsiteInspector initialData={data} onRefresh={refresh} />;
}
