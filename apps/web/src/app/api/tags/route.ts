import { NextResponse } from "next/server";
import { queryPublishedDesigns } from "@dpp/db";

export async function GET() {
  const designs = queryPublishedDesigns({});
  const styles = new Set<string>();
  const tech = new Set<string>();
  const industries = new Set<string>();
  for (const d of designs) {
    (JSON.parse(d.styles_json) as string[]).forEach((s) => styles.add(s));
    (JSON.parse(d.recommended_tech_json) as string[]).forEach((t) => tech.add(t));
    industries.add(d.industry);
  }
  return NextResponse.json({
    styles: Array.from(styles).sort(),
    technologies: Array.from(tech).sort(),
    industries: Array.from(industries).sort(),
  });
}
