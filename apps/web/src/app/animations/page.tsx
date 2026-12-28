import type { Metadata } from "next";
import { ScopeGalleryPage } from "@/components/ScopeGalleryPage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Web Animation Inspiration & Motion Prompts",
  description: "Scroll animations, marquees, 3D motion, and micro-interactions with reduced-motion specifications.",
};

export default function AnimationsPage() {
  return (
    <ScopeGalleryPage
      title="Animations & Motion"
      subtitle="GPU-composited transitions, seamless marquees, and kinetic stages with accessible reduced-motion fallbacks."
      filter={{ scope: "animation" }}
      initialScope="animation"
    />
  );
}
