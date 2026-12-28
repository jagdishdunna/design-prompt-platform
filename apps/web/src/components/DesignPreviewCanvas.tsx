"use client";

import { useEffect, useRef, useState } from "react";

function KineticShaderCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let t = 0;

    const resize = () => {
      canvas.width = canvas.offsetWidth * (window.devicePixelRatio || 1);
      canvas.height = canvas.offsetHeight * (window.devicePixelRatio || 1);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const cols = 18;
      const rows = 10;
      for (let i = 0; i <= cols; i++) {
        for (let j = 0; j <= rows; j++) {
          const x = (i / cols) * width;
          const baseY = (j / rows) * height;
          const wave = Math.sin(i * 0.45 + t) * Math.cos(j * 0.4 + t * 0.7) * (height * 0.045);
          const y = baseY + wave;
          const alpha = 0.14 + 0.22 * (0.5 + 0.5 * Math.sin(i * 0.3 + j * 0.5 + t));
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 2.2 * (window.devicePixelRatio || 1), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) {
        t += 0.025;
        raf = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

export function DesignPreviewCanvas({
  template,
  compact = false,
  capturedImageUrl,
  capturedVideoUrl,
  title,
}: {
  template: string;
  compact?: boolean;
  capturedImageUrl?: string;
  capturedVideoUrl?: string;
  title?: string;
}) {
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [cmdQuery, setCmdQuery] = useState("");
  const [pulseActive, setPulseActive] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  if (template.startsWith("captured:") && capturedVideoUrl) {
    return (
      <div className="min-h-full w-full bg-[#09090B]">
        <video
          src={capturedVideoUrl}
          poster={capturedImageUrl}
          autoPlay
          muted
          loop
          playsInline
          controls
          className="h-auto w-full object-cover object-top"
        />
      </div>
    );
  }

  if (template.startsWith("captured:") && capturedImageUrl) {
    return (
      <div className="min-h-full w-full bg-[#09090B]">
        <img
          src={capturedImageUrl}
          alt={title ? `Captured preview of ${title}` : "Captured website preview"}
          className="h-auto w-full object-cover object-top"
        />
      </div>
    );
  }

  switch (template) {
    case "obsidian-hero":
      return (
        <div className="relative min-h-full overflow-hidden bg-[#09090B] text-[#FAFAFA] selection:bg-white selection:text-black">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />
          <div className="relative border-b border-white/10 px-6 py-4 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-mono font-semibold tracking-wider">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                OBSIDIAN // TRACE
              </span>
              <div className="hidden gap-6 text-[#A1A1AA] sm:flex">
                <span>Architecture</span>
                <span>SDK</span>
                <span>Changelog</span>
              </div>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[11px]">
                v2.4.0
              </span>
            </div>
          </div>
          <div className={`relative mx-auto max-w-6xl px-6 ${compact ? "py-9" : "py-20"}`}>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
                  Sub-millisecond observability
                </span>
                <h2 className={`mt-4 font-bold tracking-tight ${compact ? "text-2xl" : "text-4xl sm:text-6xl"} leading-[1.03]`}>
                  Trace every agent step without overhead.
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A1A1AA]">
                  Deterministic span capture, token cost attribution, and replayable execution timelines built for engineering teams.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setPulseActive((v) => !v)}
                    className="rounded-md bg-[#FAFAFA] px-4 py-2 text-xs font-semibold text-[#09090B] shadow-lg shadow-white/10 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    {pulseActive ? "Telemetry Active ✓" : "Start Free Cluster"}
                  </button>
                  <button
                    type="button"
                    className="rounded-md border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-[#FAFAFA] hover:bg-white/10"
                  >
                    Read Spec
                  </button>
                </div>
              </div>
              <div
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setTilt({
                    x: ((e.clientY - r.top) / r.height - 0.5) * -8,
                    y: ((e.clientX - r.left) / r.width - 0.5) * 8,
                  });
                }}
                onMouseLeave={() => setTilt({ x: 0, y: 0 })}
                style={{
                  transform: `perspective(800px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                }}
                className="rounded-xl border border-white/15 bg-[#111113]/90 p-5 font-mono text-xs shadow-2xl transition-transform duration-150 lg:col-span-5"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3 text-[#A1A1AA]">
                  <span>LIVE PIPELINE</span>
                  <span className="text-emerald-400">99.98% OK</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {[
                    ["span.capture", "14ms", "w-[82%]"],
                    ["span.segment", "38ms", "w-[64%]"],
                    ["span.validate_json", "112ms", "w-[91%]"],
                  ].map(([name, lat, bar]) => (
                    <div key={name} className="rounded-lg border border-white/10 bg-[#09090B] p-2.5">
                      <div className="flex items-center justify-between">
                        <span>{name}</span>
                        <span className="text-emerald-400">{lat}</span>
                      </div>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div className={`h-full rounded-full bg-white/70 ${bar}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    case "monograph-editorial":
      return (
        <div className="min-h-full bg-[#FAF9F6] text-[#141413]">
          <div className="border-b border-[#E7E5E4] px-6 py-4">
            <div className="mx-auto flex max-w-6xl items-center justify-between text-xs uppercase tracking-[0.2em]">
              <span className="font-semibold">Monograph</span>
              <span className="text-[#78716C]">Index · Essays · Archive</span>
            </div>
          </div>
          <div className={`mx-auto max-w-6xl px-6 ${compact ? "py-9" : "py-20"}`}>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#78716C]">
              Issue 14 — Architectural Typography
            </p>
            <h2 className={`mt-3 max-w-3xl font-serif font-normal tracking-tight ${compact ? "text-3xl" : "text-5xl sm:text-6xl"} leading-[1.02]`}>
              Quiet digital architecture for enduring publications.
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#E7E5E4] pt-8 md:grid-cols-12">
              <div className="space-y-4 md:col-span-5">
                <p className="text-sm leading-relaxed text-[#57534E]">
                  Restrained typographic hierarchy and generous margins allow long-form visual essays to breathe across every screen size.
                </p>
                <div className="inline-flex items-center gap-2 border-b border-[#141413] pb-1 text-xs font-medium">
                  Read Essay 01 →
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 md:col-span-7">
                <div className="group flex aspect-[4/3] flex-col justify-between border border-[#D6D3D1] bg-[#F2EFE9] p-4 transition-colors hover:bg-[#141413] hover:text-[#FAF9F6]">
                  <span className="font-mono text-[10px] opacity-60">01 / GRID</span>
                  <span className="font-serif text-xl">Spatial Rhythm</span>
                </div>
                <div className="group flex aspect-[4/3] flex-col justify-between border border-[#D6D3D1] bg-[#E7E5E4]/70 p-4 transition-colors hover:bg-[#141413] hover:text-[#FAF9F6]">
                  <span className="font-mono text-[10px] opacity-60">02 / TYPE</span>
                  <span className="font-serif text-xl">Serif Pairing</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    case "bento-grid":
      return (
        <div className="min-h-full bg-white text-[#111827]">
          <div className={`mx-auto max-w-6xl px-6 ${compact ? "py-8" : "py-16"}`}>
            <div className="max-w-xl">
              <span className="font-mono text-xs uppercase tracking-wider text-[#6B7280]">Workspace Matrix</span>
              <h2 className={`mt-2 font-semibold tracking-tight ${compact ? "text-2xl" : "text-4xl"}`}>
                Built for focused sprint velocity.
              </h2>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-4">
              <div className="rounded-2xl border border-[#E5E7EB] bg-gradient-to-br from-[#F9FAFB] to-[#F3F4F6] p-5 md:col-span-2">
                <p className="font-mono text-xs text-[#6B7280]">KEYBOARD FIRST</p>
                <p className="mt-2 text-lg font-semibold">Command navigation in 12ms</p>
                <div className="mt-4 flex gap-2 font-mono text-xs">
                  <kbd className="rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1 shadow-xs">⌘K</kbd>
                  <kbd className="rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1 shadow-xs">G → D</kbd>
                </div>
              </div>
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#111827] hover:shadow-md">
                <p className="font-mono text-xs text-[#6B7280]">THROUGHPUT</p>
                <p className="mt-2 font-mono text-3xl font-semibold">4.2x</p>
                <div className="mt-3 flex items-end gap-1 h-8">
                  {[35, 55, 45, 75, 65, 95].map((h, i) => (
                    <div key={i} className="flex-1 rounded-t bg-[#111827]" style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-[#111827] bg-[#111827] p-5 text-white">
                <p className="font-mono text-xs text-[#9CA3AF]">ISOLATION</p>
                <p className="mt-2 text-sm font-medium">Zero-trust preview containers</p>
                <p className="mt-3 font-mono text-[11px] text-emerald-400">CSP: strict</p>
              </div>
            </div>
          </div>
        </div>
      );

    case "brutalist-grid":
      return (
        <div className="min-h-full bg-[#F4F4F0] font-mono text-black">
          <div className="flex justify-between border-b-2 border-black px-5 py-3 text-xs font-bold">
            <span>RAW FORMAT LAB</span>
            <span>[INDEX 04]</span>
          </div>
          <div className="p-6">
            <h2 className={`font-extrabold uppercase tracking-tighter ${compact ? "text-2xl" : "text-5xl"}`}>
              SYSTEMS OVER DECORATION.
            </h2>
            <div className="mt-6 grid grid-cols-1 border-2 border-black sm:grid-cols-3">
              {["01 / TYPOGRAPHY", "02 / PROPORTION", "03 / EXECUTION"].map((item) => (
                <div
                  key={item}
                  className="border-b-2 border-black p-4 transition-colors hover:bg-black hover:text-[#F4F4F0] sm:border-b-0 sm:border-r-2 last:border-0"
                >
                  <p className="text-xs font-bold">{item}</p>
                  <p className="mt-2 text-[11px] opacity-80">Structural grid discipline.</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "kinetix-motion":
      return (
        <div className="relative min-h-full overflow-hidden bg-[#18181B] text-white">
          <KineticShaderCanvas />
          <div className={`relative mx-auto max-w-5xl px-6 text-center ${compact ? "py-12" : "py-24"}`}>
            <span className="inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[11px] text-[#E4E4E7] backdrop-blur-sm">
              MOTION ARCHITECTURE
            </span>
            <h2 className={`mt-5 font-bold tracking-tight ${compact ? "text-3xl" : "text-5xl sm:text-7xl"}`}>
              Kinetic interfaces at 60fps.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm text-[#A1A1AA]">
              GPU-composited transforms and live particle wavefields guarded by prefers-reduced-motion.
            </p>
            <div className="mt-8 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setPulseActive((p) => !p)}
                className="rounded-md bg-white px-5 py-2.5 text-xs font-semibold text-[#18181B] shadow-lg shadow-white/15 transition-transform duration-200 hover:scale-[1.03]"
              >
                {pulseActive ? "Curve: Spring(0.22, 1)" : "Inspect Motion Curve"}
              </button>
            </div>
          </div>
        </div>
      );

    case "fintech-stats":
      return (
        <div className="min-h-full bg-[#0B1120] text-[#F8FAFC]">
          <div className={`mx-auto max-w-6xl px-6 ${compact ? "py-10" : "py-20"}`}>
            <p className="font-mono text-xs uppercase tracking-widest text-[#94A3B8]">Treasury Scale</p>
            <div className="mt-6 grid grid-cols-1 divide-y divide-[#1E293B] border border-[#1E293B] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {[
                ["99.99%", "Settlement Uptime"],
                ["140+", "Supported Currencies"],
                ["$4.2B", "Annualized Volume"],
              ].map(([num, label]) => (
                <div key={label} className="p-6 transition-colors hover:bg-[#111A2E]">
                  <p className="font-mono text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{num}</p>
                  <p className="mt-2 text-xs text-[#94A3B8]">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "pricing-tiers":
      return (
        <div className="min-h-full bg-[#F7F5F2] text-[#1C1917]">
          <div className={`mx-auto max-w-5xl px-6 ${compact ? "py-8" : "py-16"}`}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-tight">Transparent Plans</h2>
              <button
                type="button"
                onClick={() => setAnnual((a) => !a)}
                className="rounded-md border border-[#D6D3D1] bg-white px-3 py-1.5 font-mono text-xs shadow-xs"
              >
                Billing: {annual ? "Annual (-20%)" : "Monthly"}
              </button>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                ["Starter", "$0", "Browse public previews"],
                ["Pro", annual ? "$19" : "$24", "Full 17-section dev prompts"],
                ["Team", annual ? "$49" : "$59", "Shared collections & seats"],
              ].map(([name, price, desc], idx) => (
                <div
                  key={name}
                  className={`rounded-xl border p-5 transition-transform hover:-translate-y-0.5 ${
                    idx === 1 ? "border-[#1C1917] bg-[#1C1917] text-white shadow-xl" : "border-[#E7E5E4] bg-white"
                  }`}
                >
                  <p className="text-xs font-medium opacity-75">{name}</p>
                  <p className="mt-2 font-mono text-3xl font-semibold">{price}</p>
                  <p className="mt-2 text-xs opacity-80">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case "logo-marquee":
      return (
        <div className="flex min-h-full flex-col justify-center overflow-hidden bg-white py-12 text-[#09090B]">
          <p className="text-center font-mono text-[11px] uppercase tracking-widest text-[#71717A]">
            Trusted Architecture Patterns
          </p>
          <div className="mt-6 overflow-hidden">
            <div className="animate-dpp-marquee flex w-max gap-10 whitespace-nowrap font-mono text-sm font-semibold tracking-tight">
              {["VERCEL", "LINEAR", "RAYCAST", "STRIPE", "FIGMA", "RESEND", "VERCEL", "LINEAR", "RAYCAST", "STRIPE", "FIGMA", "RESEND"].map(
                (item, i) => (
                  <span key={`${item}-${i}`} className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2 text-[#52525B]">
                    {item}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      );

    case "command-modal":
      return (
        <div className="flex min-h-full items-center justify-center bg-[#09090B] p-6 text-[#FAFAFA]">
          <div className="w-full max-w-md rounded-xl border border-[#27272A] bg-[#111113] shadow-2xl">
            <div className="border-b border-[#27272A] px-4 py-3">
              <input
                type="search"
                aria-label="Command filter"
                placeholder="Filter actions or tokens..."
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                className="w-full bg-transparent text-xs outline-none placeholder:text-[#71717A]"
              />
            </div>
            <ul className="divide-y divide-[#27272A]/60 p-2 font-mono text-xs">
              {["Copy Developer Prompt", "Switch to Mobile 390px", "Save to Dark Kit", "Inspect Tokens"]
                .filter((x) => x.toLowerCase().includes(cmdQuery.toLowerCase()))
                .map((item) => (
                  <li key={item} className="rounded px-3 py-2 hover:bg-[#18181B]">
                    {item}
                  </li>
                ))}
            </ul>
          </div>
        </div>
      );

    case "grid-background":
      return (
        <div
          className="flex min-h-full items-center justify-center bg-[#FAFAFA] p-8 text-[#09090B]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #E4E4E7 1px, transparent 1px), linear-gradient(to bottom, #E4E4E7 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        >
          <div className="rounded-xl border border-[#E4E4E7] bg-white/90 px-6 py-4 text-center shadow-sm backdrop-blur-sm">
            <p className="font-mono text-xs text-[#52525B]">32px Hairline Canvas Grid</p>
            <p className="mt-1 text-lg font-semibold">Zero-Asset CSS Backdrop</p>
          </div>
        </div>
      );

    case "mesh-background":
      return (
        <div
          className="flex min-h-full items-center justify-center p-8 text-white"
          style={{
            background:
              "radial-gradient(at 20% 25%, #3F3F46 0px, transparent 55%), radial-gradient(at 80% 75%, #27272A 0px, transparent 55%), #09090B",
          }}
        >
          <div className="rounded-xl border border-white/15 bg-black/40 px-6 py-4 text-center backdrop-blur-md">
            <p className="font-mono text-xs text-[#A1A1AA]">Monochrome Mesh Field</p>
            <p className="mt-1 text-lg font-semibold">Subtle Ambient Depth</p>
          </div>
        </div>
      );

    case "accordion-faq":
    default:
      return (
        <div className="min-h-full bg-white p-6 text-[#09090B]">
          <div className="mx-auto max-w-xl divide-y divide-[#E4E4E7] border-y border-[#E4E4E7]">
            {[
              ["Are prompts framework-agnostic?", "Yes—universal 17-section structure plus tool-specific framing."],
              ["Do previews run isolated?", "All generated code builds and renders inside sandboxed previews."],
              ["Can I cancel anytime?", "Yes, billing and workspace plans remain fully configurable."],
            ].map(([q, a], idx) => (
              <div key={q} className="py-3">
                <button
                  type="button"
                  aria-expanded={openFaq === idx}
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="flex w-full items-center justify-between text-left text-xs font-semibold"
                >
                  <span>{q}</span>
                  <span className="font-mono">{openFaq === idx ? "−" : "+"}</span>
                </button>
                {openFaq === idx ? <p className="mt-2 text-xs text-[#52525B]">{a}</p> : null}
              </div>
            ))}
          </div>
        </div>
      );
  }
}
