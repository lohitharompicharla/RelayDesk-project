import path from "node:path";
import { fileURLToPath } from "node:url";
import PptxGenJS from "pptxgenjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, "..", "RelayDesk_Pitch_Deck.pptx");

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_16x9";
pptx.author = "Lohitha Rompicherla";
pptx.company = "RelayDesk";
pptx.title = "RelayDesk — Pitch Deck";

const C = {
  navy: "0F172A",
  slate700: "334155",
  slate500: "64748B",
  slate200: "E2E8F0",
  bgLight: "F8FAFC",
  white: "FFFFFF",
  indigo: "4F46E5",
  indigoLight: "EEF2FF",
  violet: "7C3AED",
  emerald: "059669",
  emeraldLight: "ECFDF5",
  amber: "D97706",
  rose: "E11D48",
};

function addHeader(slide, kicker, title, slideNum) {
  slide.background = { color: C.bgLight };
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 10,
    h: 0.08,
    fill: { color: C.indigo },
    line: { color: C.indigo },
  });
  slide.addText(kicker.toUpperCase(), {
    x: 0.6,
    y: 0.3,
    w: 6,
    h: 0.25,
    fontSize: 10,
    bold: true,
    color: C.indigo,
    fontFace: "Calibri",
  });
  slide.addText(title, {
    x: 0.6,
    y: 0.52,
    w: 8.5,
    h: 0.5,
    fontSize: 24,
    bold: true,
    color: C.navy,
    fontFace: "Calibri",
  });
  slide.addText(`RelayDesk  |  ${slideNum} / 8`, {
    x: 7.6,
    y: 5.25,
    w: 1.8,
    h: 0.25,
    fontSize: 9,
    align: "right",
    color: C.slate500,
    fontFace: "Calibri",
  });
}

function addCard(slide, x, y, w, h, borderColor = C.slate200, fill = C.white) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.12,
    fill: { color: fill },
    line: { color: borderColor, width: 1 },
  });
}

// =========================================================
// SLIDE 1: INTRODUCTION
// =========================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.navy };

  // Brand icon box
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.8,
    y: 1.1,
    w: 0.85,
    h: 0.85,
    rectRadius: 0.18,
    fill: { color: C.indigo },
    line: { color: C.violet, width: 1.5 },
  });
  s.addText("RD", {
    x: 0.8,
    y: 1.1,
    w: 0.85,
    h: 0.85,
    fontSize: 24,
    bold: true,
    color: C.white,
    align: "center",
    valign: "middle",
    fontFace: "Calibri",
  });

  s.addText("RelayDesk", {
    x: 1.85,
    y: 1.18,
    w: 5.5,
    h: 0.65,
    fontSize: 40,
    bold: true,
    color: C.white,
    fontFace: "Calibri",
  });

  s.addText("From project creation to client approval — everything in one place.", {
    x: 0.8,
    y: 2.2,
    w: 8.2,
    h: 0.8,
    fontSize: 22,
    bold: true,
    color: "A5B4FC",
    fontFace: "Calibri",
  });

  s.addText(
    "MCP-powered client delivery and agency operations workspace built for freelancers and small digital agencies.",
    {
      x: 0.8,
      y: 3.05,
      w: 7.8,
      h: 0.6,
      fontSize: 14,
      color: "CBD5E1",
      fontFace: "Calibri",
    }
  );

  // Meta pills at bottom
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.8,
    y: 4.15,
    w: 3.8,
    h: 0.85,
    rectRadius: 0.12,
    fill: { color: "1E293B" },
    line: { color: "334155", width: 1 },
  });
  s.addText("FOUNDER", {
    x: 1.0,
    y: 4.25,
    w: 3.4,
    h: 0.22,
    fontSize: 9,
    bold: true,
    color: "818CF8",
  });
  s.addText("Lohitha Rompicherla", {
    x: 1.0,
    y: 4.48,
    w: 3.4,
    h: 0.35,
    fontSize: 15,
    bold: true,
    color: C.white,
  });

  s.addShape(pptx.ShapeType.roundRect, {
    x: 4.85,
    y: 4.15,
    w: 4.35,
    h: 0.85,
    rectRadius: 0.12,
    fill: { color: "1E293B" },
    line: { color: "334155", width: 1 },
  });
  s.addText("BUSINESS CATEGORY", {
    x: 5.05,
    y: 4.25,
    w: 3.9,
    h: 0.22,
    fontSize: 9,
    bold: true,
    color: "818CF8",
  });
  s.addText("B2B SaaS / Client Project Management & Agency Ops", {
    x: 5.05,
    y: 4.48,
    w: 3.9,
    h: 0.35,
    fontSize: 13,
    bold: true,
    color: C.white,
  });
}

// =========================================================
// SLIDE 2: PROBLEM
// =========================================================
{
  const s = pptx.addSlide();
  addHeader(
    s,
    "The Problem",
    "Small Agencies Lose Hours Every Week to Operational Friction",
    2
  );

  const problems = [
    {
      title: "Disconnected Tools",
      desc: "Projects live in spreadsheets, tasks in chat threads, and deliverables in email links with no single source of truth.",
      accent: C.indigo,
    },
    {
      title: "Missed Deadlines",
      desc: "Without linked milestones and real-time progress tracking, bottlenecks surface only after a delivery date slips.",
      accent: C.rose,
    },
    {
      title: "Scattered Communication",
      desc: "Founders spend non-billable hours drafting status updates and copying notes manually between AI chats and PM boards.",
      accent: C.amber,
    },
    {
      title: "Delayed Client Approvals",
      desc: "Chasing clients over email or WhatsApp for sign-off stalls sprints and leaves revision feedback undocumented.",
      accent: C.violet,
    },
  ];

  problems.forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.6 + col * 4.5;
    const y = 1.25 + row * 1.9;
    addCard(s, x, y, 4.25, 1.7);
    s.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 0.1,
      h: 1.7,
      fill: { color: p.accent },
      line: { color: p.accent },
    });
    s.addText(p.title, {
      x: x + 0.28,
      y: y + 0.22,
      w: 3.7,
      h: 0.35,
      fontSize: 16,
      bold: true,
      color: C.navy,
    });
    s.addText(p.desc, {
      x: x + 0.28,
      y: y + 0.65,
      w: 3.75,
      h: 0.85,
      fontSize: 12,
      color: C.slate700,
    });
  });
}

// =========================================================
// SLIDE 3: SOLUTION
// =========================================================
{
  const s = pptx.addSlide();
  addHeader(
    s,
    "The Solution",
    "RelayDesk: Natural-Language Operations + Permanent SaaS Workspace",
    3
  );

  // Left value prop
  addCard(s, 0.6, 1.25, 4.3, 3.8);
  s.addText("What RelayDesk Delivers", {
    x: 0.85,
    y: 1.48,
    w: 3.8,
    h: 0.35,
    fontSize: 16,
    bold: true,
    color: C.indigo,
  });

  const bullets = [
    "Operate via Claude MCP: Create projects, milestones, tasks & client updates in one prompt.",
    "Persistent MongoDB Workspace: Every record stays live after the chat ends.",
    "Two-Way Team Collaboration: Edit tasks in a Linear-style Kanban board; Claude reads the latest state.",
    "Client Approval Portal: Share revocable links for instant client sign-offs & revision logs.",
  ];
  s.addText(
    bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
    {
      x: 0.85,
      y: 1.95,
      w: 3.8,
      h: 2.9,
      fontSize: 12,
      color: C.slate700,
      paraSpaceAfter: 10,
    }
  );

  // Right: Visual Dashboard Preview Mockup
  addCard(s, 5.15, 1.25, 4.25, 3.8, C.indigo, C.white);
  s.addText("LIVE DASHBOARD WORKSPACE PREVIEW", {
    x: 5.4,
    y: 1.42,
    w: 3.7,
    h: 0.25,
    fontSize: 10,
    bold: true,
    color: C.indigo,
  });

  // Mini KPI boxes inside mockup
  const kpis = [
    { label: "Projects", val: "4" },
    { label: "Active", val: "3" },
    { label: "Pending Sign-Off", val: "2" },
  ];
  kpis.forEach((k, i) => {
    addCard(s, 5.4 + i * 1.28, 1.78, 1.18, 0.82, C.slate200, C.bgLight);
    s.addText(k.label, {
      x: 5.45 + i * 1.28,
      y: 1.85,
      w: 1.08,
      h: 0.22,
      fontSize: 8.5,
      color: C.slate500,
      align: "center",
    });
    s.addText(k.val, {
      x: 5.45 + i * 1.28,
      y: 2.1,
      w: 1.08,
      h: 0.35,
      fontSize: 16,
      bold: true,
      color: C.navy,
      align: "center",
    });
  });

  // Mini Kanban preview bars
  const stages = [
    { title: "Corporate Website Redesign", pct: "25%", bar: 0.9 },
    { title: "FinPulse Onboarding Portal", pct: "60%", bar: 2.1 },
    { title: "GreenLeaf Brand Campaign", pct: "75%", bar: 2.6 },
  ];
  stages.forEach((st, i) => {
    const sy = 2.82 + i * 0.68;
    s.addText(`${st.title} (${st.pct})`, {
      x: 5.4,
      y: sy,
      w: 3.7,
      h: 0.24,
      fontSize: 10,
      bold: true,
      color: C.navy,
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: 5.4,
      y: sy + 0.28,
      w: 3.7,
      h: 0.16,
      rectRadius: 0.08,
      fill: { color: C.slate200 },
      line: { color: C.slate200 },
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: 5.4,
      y: sy + 0.28,
      w: st.bar,
      h: 0.16,
      rectRadius: 0.08,
      fill: { color: C.indigo },
      line: { color: C.indigo },
    });
  });
}

// =========================================================
// SLIDE 4: HOW IT WORKS
// =========================================================
{
  const s = pptx.addSlide();
  addHeader(
    s,
    "Architecture & Flow",
    "How It Works: True Two-Way Sync via Streamable HTTP MCP",
    4
  );

  const steps = [
    { step: "1. Founder", sub: "Natural-language prompt in Claude", fill: C.navy },
    { step: "2. Claude", sub: "Plans milestones, tasks & updates", fill: C.indigo },
    { step: "3. MCP", sub: "Authenticated Streamable HTTP tools", fill: C.violet },
    { step: "4. RelayDesk", sub: "Zod validation & business services", fill: C.indigo },
    { step: "5. MongoDB", sub: "Permanent workspace & audit logs", fill: C.emerald },
  ];

  steps.forEach((st, i) => {
    const x = 0.55 + i * 1.82;
    s.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.45,
      w: 1.62,
      h: 1.35,
      rectRadius: 0.12,
      fill: { color: st.fill },
      line: { color: st.fill },
    });
    s.addText(st.step, {
      x,
      y: 1.65,
      w: 1.62,
      h: 0.35,
      fontSize: 13,
      bold: true,
      color: C.white,
      align: "center",
    });
    s.addText(st.sub, {
      x: x + 0.08,
      y: 2.05,
      w: 1.46,
      h: 0.6,
      fontSize: 10,
      color: C.white,
      align: "center",
    });
    if (i < steps.length - 1) {
      s.addText("→", {
        x: x + 1.62,
        y: 1.9,
        w: 0.2,
        h: 0.4,
        fontSize: 16,
        bold: true,
        color: C.slate500,
        align: "center",
      });
    }
  });

  addCard(s, 0.55, 3.15, 8.9, 1.85, C.indigo, C.indigoLight);
  s.addText("Two-Way Loop Between Claude & the RelayDesk Web Dashboard", {
    x: 0.85,
    y: 3.35,
    w: 8.3,
    h: 0.32,
    fontSize: 14,
    bold: true,
    color: C.indigo,
  });
  s.addText(
    "• Create via Claude: Claude calls create_project, create_milestone, create_task, and create_client_update — immediately visible in RelayDesk.\n• Edit in Dashboard: Team members drag Kanban cards, adjust deadlines, and share Client Portal links in the web UI.\n• Query Back in Claude: Asking 'Show me the latest status' triggers get_project_summary to read live MongoDB progress.",
    {
      x: 0.85,
      y: 3.72,
      w: 8.3,
      h: 1.15,
      fontSize: 12,
      color: C.navy,
      paraSpaceAfter: 6,
    }
  );
}

// =========================================================
// SLIDE 5: PRODUCT FEATURES
// =========================================================
{
  const s = pptx.addSlide();
  addHeader(
    s,
    "Product Suite",
    "Everything an Agency Needs From Kickoff to Sign-Off",
    5
  );

  const features = [
    {
      title: "Project Workspaces",
      desc: "Track client engagements, budgets in ₹, start/deadline dates, team members, and auto-calculated completion %.",
    },
    {
      title: "Kanban Task Board",
      desc: "4-stage Kanban (To Do, In Progress, In Review, Completed) with drag-and-drop, priorities, and list filters.",
    },
    {
      title: "Milestone Timelines",
      desc: "Organize delivery into sequential phases, track target dates, and roll up task progress per milestone.",
    },
    {
      title: "Client Approval Portal",
      desc: "Shareable, revocable external URLs where clients inspect deliverables and Approve or Request Revisions.",
    },
    {
      title: "Client Directory",
      desc: "Centralized client profiles, contact info, notes, and linked project history across the agency.",
    },
    {
      title: "Full Activity Audit Log",
      desc: "Every action tagged by source (Web App, Claude MCP, or Client Portal) for complete accountability.",
    },
  ];

  features.forEach((f, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 0.6 + col * 3.0;
    const y = 1.25 + row * 1.9;
    addCard(s, x, y, 2.8, 1.7);
    s.addText(f.title, {
      x: x + 0.2,
      y: y + 0.22,
      w: 2.4,
      h: 0.35,
      fontSize: 14,
      bold: true,
      color: C.indigo,
    });
    s.addText(f.desc, {
      x: x + 0.2,
      y: y + 0.62,
      w: 2.4,
      h: 0.9,
      fontSize: 11.5,
      color: C.slate700,
    });
  });
}

// =========================================================
// SLIDE 6: COMPETITIVE ADVANTAGE
// =========================================================
{
  const s = pptx.addSlide();
  addHeader(
    s,
    "Why RelayDesk Wins",
    "Structural Cost & Workflow Advantages Over Traditional PM Tools",
    6
  );

  const rows = [
    {
      title: "Zero Internal AI API Costs",
      desc: "Unlike AI-wrapper SaaS apps paying per-token OpenAI/Anthropic bills, RelayDesk runs zero AI APIs internally—preserving ~85%+ SaaS gross margins.",
    },
    {
      title: "Bring-Your-Own Claude Subscription",
      desc: "Customers already pay for Claude. RelayDesk connects directly via official Streamable HTTP MCP so they get instant ROI with no extra AI seat tax.",
    },
    {
      title: "Persistent Business Records & Shared Workspace",
      desc: "Chat threads end, but MongoDB records remain structured, searchable, and editable by teammates and clients anytime.",
    },
    {
      title: "Genuine 12-Tool MCP Operations Engine",
      desc: "Purpose-built for client delivery (projects, milestones, Kanban tasks, client updates, and approvals) rather than generic to-do lists.",
    },
  ];

  rows.forEach((r, i) => {
    const y = 1.25 + i * 0.96;
    addCard(s, 0.6, y, 8.8, 0.84, C.slate200, C.white);
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.78,
      y: y + 0.22,
      w: 0.4,
      h: 0.4,
      rectRadius: 0.08,
      fill: { color: C.indigoLight },
      line: { color: C.indigoLight },
    });
    s.addText(`${i + 1}`, {
      x: 0.78,
      y: y + 0.22,
      w: 0.4,
      h: 0.4,
      fontSize: 12,
      bold: true,
      color: C.indigo,
      align: "center",
      valign: "middle",
    });
    s.addText(r.title, {
      x: 1.35,
      y: y + 0.1,
      w: 7.8,
      h: 0.28,
      fontSize: 13.5,
      bold: true,
      color: C.navy,
    });
    s.addText(r.desc, {
      x: 1.35,
      y: y + 0.4,
      w: 7.8,
      h: 0.36,
      fontSize: 11,
      color: C.slate700,
    });
  });
}

// =========================================================
// SLIDE 7: BUSINESS MODEL
// =========================================================
{
  const s = pptx.addSlide();
  addHeader(
    s,
    "Business Model",
    "Transparent SaaS Pricing With High Gross Margins",
    7
  );

  const tiers = [
    {
      name: "Starter",
      price: "₹499 / month",
      target: "Solo Freelancers",
      items: "Up to 5 active projects\nMCP server connection\nClient Approval Portal",
      featured: false,
    },
    {
      name: "Professional",
      price: "₹999 / month",
      target: "Growing Studios",
      items: "Unlimited projects & tasks\nUp to 5 team members\nCustom portal branding & audit logs",
      featured: true,
    },
    {
      name: "Agency",
      price: "₹1,999 / month",
      target: "Multi-Client Agencies",
      items: "Unlimited seats & clients\nMulti-key MCP access\nPriority support & SLA exports",
      featured: false,
    },
  ];

  tiers.forEach((t, i) => {
    const x = 0.6 + i * 3.0;
    addCard(
      s,
      x,
      1.25,
      2.8,
      2.45,
      t.featured ? C.indigo : C.slate200,
      t.featured ? C.indigoLight : C.white
    );
    s.addText(t.name, {
      x: x + 0.2,
      y: 1.4,
      w: 2.4,
      h: 0.28,
      fontSize: 14,
      bold: true,
      color: t.featured ? C.indigo : C.navy,
    });
    s.addText(t.price, {
      x: x + 0.2,
      y: 1.7,
      w: 2.4,
      h: 0.4,
      fontSize: 20,
      bold: true,
      color: C.navy,
    });
    s.addText(t.target, {
      x: x + 0.2,
      y: 2.1,
      w: 2.4,
      h: 0.25,
      fontSize: 10.5,
      bold: true,
      color: C.slate500,
    });
    s.addText(t.items, {
      x: x + 0.2,
      y: 2.45,
      w: 2.4,
      h: 1.1,
      fontSize: 11,
      color: C.slate700,
    });
  });

  // Acquisition & unit economics assumptions
  addCard(s, 0.6, 3.9, 8.8, 1.15);
  s.addText("Go-To-Market & Unit Economics Assumptions (Illustrative)", {
    x: 0.85,
    y: 4.02,
    w: 8.3,
    h: 0.28,
    fontSize: 12.5,
    bold: true,
    color: C.indigo,
  });
  s.addText(
    "• Acquisition: Product-led growth via Claude MCP directory, IndieHackers/LinkedIn agency demos, and viral 'Powered by RelayDesk' links on Client Approval Portals.\n• Economics: Zero LLM API cost per seat keeps hosting + MongoDB cost low (~₹40–₹70/workspace/month at scale), enabling healthy payback from month 1.",
    {
      x: 0.85,
      y: 4.32,
      w: 8.3,
      h: 0.65,
      fontSize: 11,
      color: C.slate700,
    }
  );
}

// =========================================================
// SLIDE 8: FUTURE VISION
// =========================================================
{
  const s = pptx.addSlide();
  addHeader(
    s,
    "Roadmap & Vision",
    "From First 100 Agencies to the OS for AI-Native Services",
    8
  );

  const milestones = [
    {
      phase: "Phase 1: First 100 Customers",
      timeline: "Months 1–4",
      color: C.indigo,
      points:
        "• Launch one-click Claude MCP connector & agency templates\n• Partner with 20 boutique dev & design studios for weekly feedback\n• Viral loop via Client Approval Portal links",
    },
    {
      phase: "Phase 2: 1-Year Roadmap",
      timeline: "Months 5–12",
      color: C.violet,
      points:
        "• Milestone-triggered invoicing & Razorpay/Stripe payment links\n• Slack, WhatsApp & email notifications on client approvals\n• Retainer hours tracking & team workload view",
    },
    {
      phase: "Phase 3: 3-Year Vision",
      timeline: "Years 2–3",
      color: C.emerald,
      points:
        "• Become the default system of record for AI-first service firms\n• Multi-agent MCP interoperability across delivery, QA & finance\n• Marketplace of reusable agency delivery playbooks",
    },
  ];

  milestones.forEach((m, i) => {
    const x = 0.6 + i * 3.0;
    addCard(s, x, 1.25, 2.8, 2.7);
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.25,
      w: 2.8,
      h: 0.1,
      fill: { color: m.color },
      line: { color: m.color },
    });
    s.addText(m.timeline, {
      x: x + 0.2,
      y: 1.45,
      w: 2.4,
      h: 0.24,
      fontSize: 10,
      bold: true,
      color: m.color,
    });
    s.addText(m.phase, {
      x: x + 0.2,
      y: 1.7,
      w: 2.4,
      h: 0.45,
      fontSize: 14,
      bold: true,
      color: C.navy,
    });
    s.addText(m.points, {
      x: x + 0.2,
      y: 2.22,
      w: 2.4,
      h: 1.55,
      fontSize: 11,
      color: C.slate700,
    });
  });

  // Closing Banner
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 4.18,
    w: 8.8,
    h: 0.85,
    rectRadius: 0.12,
    fill: { color: C.navy },
    line: { color: C.navy },
  });
  s.addText(
    "RelayDesk — Claude thinks. RelayDesk executes. Clients approve.",
    {
      x: 0.8,
      y: 4.35,
      w: 8.4,
      h: 0.5,
      fontSize: 17,
      bold: true,
      color: C.white,
      align: "center",
      valign: "middle",
    }
  );
}

await pptx.writeFile({ fileName: outPath });
console.log("Generated Pitch Deck:", outPath);
