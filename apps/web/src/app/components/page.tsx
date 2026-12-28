import type { Metadata } from "next";
import { ScopeGalleryPage } from "@/components/ScopeGalleryPage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "UI Component Inspiration & React Prompts",
  description: "Accessible command palettes, accordions, modals, and interactive UI components in React and TypeScript.",
};

export default function ComponentsPage() {
  return (
    <ScopeGalleryPage
      title="UI Components"
      subtitle="Keyboard-accessible command palettes, hairline accordions, and modular React/Next.js .tsx primitives."
      filter={{ scope: "component" }}
      initialScope="component"
    />
  );
}
