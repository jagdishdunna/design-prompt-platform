"use client";

import { useEffect, useState } from "react";
import { Shader, Swirl, ChromaFlow, FlutedGlass } from "shaders/react";

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const compute = () => {
      const meta = document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
      if (meta === "dark") return true;
      if (meta === "light") return false;
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    };

    setIsDark(compute());

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMq = () => setIsDark(compute());
    mq.addEventListener("change", onMq);

    const metaEl = document.querySelector('meta[name="color-scheme"]');
    const observer = metaEl
      ? new MutationObserver(() => setIsDark(compute()))
      : null;
    if (metaEl && observer) {
      observer.observe(metaEl, { attributes: true, attributeFilter: ["content"] });
    }

    return () => {
      mq.removeEventListener("change", onMq);
      observer?.disconnect();
    };
  }, []);

  return isDark;
}

/**
 * Full-bleed WebGPU/WebGL shader stack for the homepage hero background (light & dark).
 */
export function HeroShader() {
  const isDark = useIsDarkMode();

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-90">
      <Shader className="h-full w-full">
        <Swirl
          colorA={isDark ? "#09090b" : "#ffffff"}
          colorB={isDark ? "#18181b" : "#f0f0f0"}
          detail={1.7}
        />
        <ChromaFlow
          baseColor={isDark ? "#09090b" : "#ffffff"}
          upColor={isDark ? "#4C3F91" : "#AA9FEB"}
          leftColor={isDark ? "#2D2654" : "#D7BBE5"}
          downColor={isDark ? "#1E293B" : "#E0F9C1"}
          rightColor={isDark ? "#312E81" : "#B9DFE5"}
          momentum={10}
          radius={1.6}
          intensity={isDark ? 0.85 : 0.8}
        />
        <FlutedGlass
          aberration={0.61}
          angle={31}
          frequency={8}
          highlight={isDark ? 0.14 : 0.12}
          highlightColor={isDark ? "#818CF8" : "#C0B7E6"}
          highlightSoftness={0}
          lightAngle={-90}
          refraction={4}
          shape="rounded"
          softness={1}
          speed={0.15}
        />
      </Shader>
    </div>
  );
}
