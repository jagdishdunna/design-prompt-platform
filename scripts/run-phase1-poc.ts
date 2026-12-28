import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { getDashboardStats, getWebsiteInspectorData, resetDbForTests } from "@dpp/db";
import { executeExtractionJob, submitWebsiteForExtraction } from "@dpp/pipeline";
import { getWorkspaceRoot } from "@dpp/configuration";

interface TestArchetype {
  slug: string;
  title: string;
  category: string;
  industry: string;
  attribution: string;
  html: string;
}

const ARCHETYPES: TestArchetype[] = [
  {
    slug: "01-dark-saas-hero",
    title: "Obsidian AI Telemetry",
    category: "saas",
    industry: "developer-tools",
    attribution: "Demo Test Fixture 01",
    html: `<body style="margin:0;background:#09090B;color:#FAFAFA;font-family:system-ui">
      <header style="height:64px;display:flex;justify-content:space-between;align-items:center;padding:0 40px;border-bottom:1px solid #27272A"><span>Telemetry</span><nav>Docs · Pricing</nav></header>
      <section style="padding:96px 40px;max-width:1280px;margin:auto"><h1 style="font-size:64px;font-weight:700">Real-time AI observability.</h1><p>Zero-overhead tracing for production agents.</p><button style="padding:12px 24px;background:#FAFAFA;color:#09090B;border:0">Start free</button></section>
      <section style="padding:64px 40px;max-width:1280px;margin:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:24px"><article><h2>Traces</h2></article><article><h2>Evaluations</h2></article><article><h2>Alerts</h2></article></section>
      <footer style="padding:40px;border-top:1px solid #27272A">Copyright 2026</footer></body>`,
  },
  {
    slug: "02-editorial-portfolio",
    title: "Studio Monograph",
    category: "portfolio",
    industry: "creative-agency",
    attribution: "Demo Test Fixture 02",
    html: `<body style="margin:0;background:#FAF9F6;color:#141413;font-family:Georgia,serif">
      <header style="height:72px;padding:0 48px;display:flex;align-items:center;justify-content:space-between"><span>Monograph</span><nav>Index · Archive · Contact</nav></header>
      <section style="padding:100px 48px;max-width:1320px;margin:auto"><h1 style="font-size:72px;font-weight:400;line-height:1.05">Architecture for digital publications.</h1></section>
      <section style="padding:64px 48px;max-width:1320px;margin:auto;display:grid;grid-template-columns:repeat(2,1fr);gap:32px"><article><h2>Selected Work 01</h2></article><article><h2>Selected Work 02</h2></article></section>
      <footer style="padding:48px">Privacy & Terms</footer></body>`,
  },
  {
    slug: "03-bento-product",
    title: "GridCraft Workspace",
    category: "technology",
    industry: "productivity",
    attribution: "Demo Test Fixture 03",
    html: `<body style="margin:0;background:#FFFFFF;color:#111827;font-family:system-ui">
      <header style="height:64px;padding:0 32px;display:flex;align-items:center"><span>GridCraft</span></header>
      <section style="padding:80px 32px;max-width:1200px;margin:auto"><h1 style="font-size:52px;font-weight:700">Organize complex product sprints.</h1></section>
      <section style="padding:48px 32px;max-width:1200px;margin:auto;display:grid;grid-template-columns:repeat(4,1fr);gap:16px"><article><h2>Features</h2></article><article><h2>Roadmaps</h2></article><article><h2>Metrics</h2></article><article><h2>Sync</h2></article></section>
      <section style="padding:64px 32px;max-width:1200px;margin:auto"><h2>Pricing</h2><p>Pro $19 / month</p></section>
      <footer style="padding:32px">GridCraft Inc.</footer></body>`,
  },
  {
    slug: "04-brutalist-agency",
    title: "RAW FORMAT LAB",
    category: "agency",
    industry: "branding",
    attribution: "Demo Test Fixture 04",
    html: `<body style="margin:0;background:#F4F4F0;color:#000000;font-family:monospace">
      <header style="height:68px;border-bottom:2px solid #000;padding:0 24px;display:flex;align-items:center"><span>RAW LAB</span></header>
      <section style="padding:72px 24px;border-bottom:2px solid #000"><h1 style="font-size:68px;font-weight:800">SYSTEMS OVER DECORATION.</h1></section>
      <section style="padding:48px 24px;display:grid;grid-template-columns:repeat(2,1fr);gap:0"><article style="border:2px solid #000;padding:24px"><h2>Case Studies</h2></article><article style="border:2px solid #000;padding:24px"><h2>Capabilities</h2></article></section>
      <footer style="padding:24px;border-top:2px solid #000">Copyright 2026</footer></body>`,
  },
  {
    slug: "05-fintech-statistics",
    title: "LedgerCore Treasury",
    category: "saas",
    industry: "fintech",
    attribution: "Demo Test Fixture 05",
    html: `<body style="margin:0;background:#0B1120;color:#F8FAFC;font-family:system-ui">
      <header style="height:64px;padding:0 40px;display:flex;align-items:center"><span>LedgerCore</span></header>
      <section style="padding:88px 40px;max-width:1280px;margin:auto"><h1 style="font-size:56px">Programmable corporate treasury.</h1></section>
      <section style="padding:48px 40px;max-width:1280px;margin:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:24px"><div><strong>99.99%</strong><p>uptime</p></div><div><strong>140+</strong><p>currencies</p></div><div><strong>4.2B</strong><p>volume</p></div></section>
      <footer style="padding:40px">LedgerCore Financial</footer></body>`,
  },
  {
    slug: "06-luxury-ecommerce",
    title: "Atelier Nord",
    category: "ecommerce",
    industry: "fashion",
    attribution: "Demo Test Fixture 06",
    html: `<body style="margin:0;background:#F7F5F2;color:#1C1917;font-family:Georgia,serif">
      <header style="height:72px;padding:0 48px;display:flex;justify-content:center;align-items:center"><span>ATELIER NORD</span></header>
      <section style="padding:96px 48px;text-align:center"><h1 style="font-size:60px;font-weight:400">Autumn Tailoring Collection</h1></section>
      <section style="padding:48px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px"><article><h2>Outerwear</h2></article><article><h2>Knitwear</h2></article><article><h2>Accessories</h2></article></section>
      <footer style="padding:48px;text-align:center">Copyright Atelier Nord</footer></body>`,
  },
  {
    slug: "07-startup-faq-cta",
    title: "PulseFlow Automation",
    category: "startup",
    industry: "workflow",
    attribution: "Demo Test Fixture 07",
    html: `<body style="margin:0;background:#FFFFFF;color:#09090B;font-family:system-ui">
      <header style="height:64px;padding:0 32px;display:flex;align-items:center"><span>PulseFlow</span></header>
      <section style="padding:84px 32px;max-width:1120px;margin:auto"><h1 style="font-size:52px">Automate internal handoffs.</h1></section>
      <section style="padding:48px 32px;max-width:1120px;margin:auto"><h2>Frequently asked questions</h2><p>How does scheduling work?</p></section>
      <section style="padding:56px 32px;max-width:1120px;margin:auto;background:#F4F4F5"><h2>Ready to get started?</h2><button>Book a demo</button></section>
      <footer style="padding:32px">PulseFlow</footer></body>`,
  },
  {
    slug: "08-restaurant-editorial",
    title: "Osteria Terra",
    category: "landing-page",
    industry: "hospitality",
    attribution: "Demo Test Fixture 08",
    html: `<body style="margin:0;background:#1C1917;color:#F5F5F4;font-family:Georgia,serif">
      <header style="height:72px;padding:0 40px;display:flex;justify-content:space-between;align-items:center"><span>Osteria Terra</span><nav>Menu · Reservations</nav></header>
      <section style="padding:96px 40px;max-width:1200px;margin:auto"><h1 style="font-size:64px;font-weight:400">Seasonal wood-fired dining.</h1></section>
      <section style="padding:48px 40px;max-width:1200px;margin:auto"><h2>Contact & Reservations</h2><form><button type="button">Reserve Table</button></form></section>
      <footer style="padding:40px">Osteria Terra · Privacy</footer></body>`,
  },
  {
    slug: "09-testimonial-showcase",
    title: "Veritas Cloud",
    category: "saas",
    industry: "infrastructure",
    attribution: "Demo Test Fixture 09",
    html: `<body style="margin:0;background:#FAFAFA;color:#18181B;font-family:system-ui">
      <header style="height:64px;padding:0 32px;display:flex;align-items:center"><span>Veritas</span></header>
      <section style="padding:80px 32px;max-width:1280px;margin:auto"><h1 style="font-size:54px">Edge deployments in 40 regions.</h1></section>
      <section style="padding:48px 32px;max-width:1280px;margin:auto"><h2>Trusted by engineering teams</h2><p>Customers say latency dropped 45%.</p></section>
      <footer style="padding:32px">Veritas Cloud Inc.</footer></body>`,
  },
  {
    slug: "10-motion-showcase",
    title: "Kinetix Shader Lab",
    category: "technology",
    industry: "creative-dev",
    attribution: "Demo Test Fixture 10",
    html: `<body style="margin:0;background:#18181B;color:#FFFFFF;font-family:system-ui">
      <style>.float-cta{transition:transform 240ms cubic-bezier(0.22,1,0.36,1),opacity 200ms ease}</style>
      <header style="height:64px;padding:0 40px;display:flex;align-items:center;position:sticky;top:0"><span>Kinetix</span></header>
      <section style="padding:96px 40px;max-width:1440px;margin:auto"><h1 style="font-size:72px;font-weight:700">Interactive motion architecture.</h1><a class="float-cta" href="#lab">Launch Lab</a></section>
      <section style="padding:64px 40px;max-width:1440px;margin:auto;display:grid;grid-template-columns:repeat(3,1fr);gap:24px"><article><h2>Shaders</h2></article><article><h2>Transitions</h2></article><article><h2>Physics</h2></article></section>
      <footer style="padding:40px">Kinetix · Privacy</footer></body>`,
  },
];

async function main() {
  const root = getWorkspaceRoot();
  process.env.DPP_DB_PATH = path.join(root, "storage", "dpp_phase1.db");
  process.env.DPP_STORAGE_ROOT = path.join(root, "storage");
  resetDbForTests();

  const server = http.createServer((req, res) => {
    const slug = (req.url ?? "/").replace(/^\/+/, "");
    const found = ARCHETYPES.find((a) => a.slug === slug);
    if (!found) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><html lang="en"><head><title>${found.title}</title></head>${found.html}</html>`);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  console.log(`Phase 1 PoC Test Harness running at ${baseUrl}`);
  const summary: Array<{ title: string; sections: number; prompts: number; status: string }> = [];

  try {
    for (const arch of ARCHETYPES) {
      const targetUrl = `${baseUrl}/${arch.slug}`;
      const submitted = await submitWebsiteForExtraction({
        url: targetUrl,
        sourceName: "Manual Submission",
        attribution: arch.attribution,
        permissionStatus: "ORIGINAL_SYNTHESIS_ONLY",
        category: arch.category,
        industry: arch.industry,
        priority: 5,
        allowLoopbackForLocalTests: true,
        options: {
          captureDesktop: true,
          captureLaptop: false,
          captureTablet: true,
          captureMobile: true,
          captureFullPage: true,
          detectSections: true,
          analyseTypography: true,
          analyseColors: true,
          analyseSpacing: true,
          analyseAnimations: true,
          generatePrompts: true,
          generateDesign: false,
        },
      });

      const res = await executeExtractionJob({
        jobId: submitted.jobId,
        allowLoopbackForLocalTests: true,
      });
      const inspector = getWebsiteInspectorData(res.websiteId);
      summary.push({
        title: arch.title,
        sections: res.sectionsCount,
        prompts: res.promptsCount,
        status: inspector?.website.processing_status ?? "UNKNOWN",
      });
      console.log(`✓ Extracted [${arch.title}] -> ${res.sectionsCount} sections, ${res.promptsCount} prompts (${inspector?.website.processing_status})`);
    }

    const stats = getDashboardStats();
    console.log("\n=== Phase 1 PoC Aggregate Metrics ===");
    console.log(JSON.stringify({ stats, summary }, null, 2));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
