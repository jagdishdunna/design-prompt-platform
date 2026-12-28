import type { Metadata } from "next";
import { ScopeGalleryPage } from "@/components/ScopeGalleryPage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Website Background Patterns & Shaders",
  description: "Hairline CSS grids, mesh gradients, and ambient surfaces for modern web interfaces.",
};

export default function BackgroundsPage() {
  return (
    <ScopeGalleryPage
      title="Backgrounds & Surfaces"
      subtitle="Zero-asset CSS grids, subtle mesh gradients, and atmospheric canvases."
      filter={{ scope: "background" }}
      initialScope="background"
    />
  );
}
