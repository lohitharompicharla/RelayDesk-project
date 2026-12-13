# RelayDesk

**From project creation to client approval — everything in one place.**

RelayDesk is an MCP-powered client delivery and agency operations SaaS platform built for freelancers, web/software studios, marketing agencies, and consulting teams.

Users operate their business in natural language through **Claude** via a genuine **Model Context Protocol (MCP)** server (Streamable HTTP transport), while RelayDesk executes real database operations, persists structured workspace records in **MongoDB**, provides a polished **Linear/Stripe-inspired SaaS dashboard**, and offers a **revocable Client Approval Portal**.

> **Zero AI API Keys Inside RelayDesk:** RelayDesk contains no OpenAI, Anthropic, or Gemini SDK/API calls. Claude performs the thinking and writing using the customer's own Claude subscription; RelayDesk executes the business logic and stores permanent state.

---

## Key Features

- **Overview Dashboard:** Live MongoDB KPIs (total/active/completed projects, overdue tasks, pending approvals), project progress bars, Kanban pipeline chart, upcoming deadlines & milestones, and real-time activity feed.
- **Project Management:** Full CRUD + archive, client assignment, team members, ₹ INR budgets, start/deadline dates, automatic completion percentage calculation.
- **Task Management & Kanban Board:** Interactive 4-stage Kanban board (`To Do`, `In Progress`, `In Review`, `Completed`) with drag-and-drop, list view toggle, priority tags, and filters.
- **Milestone Timelines:** Grouped project timelines, milestone creation/editing, completion toggles, and linked task progress.
- **Client Directory:** Client contact records, notes, and linked projects overview.
- **Client Approval Portal:** Dedicated external client page (`/portal/:token`) gated by revocable tokens where clients inspect progress, milestones, and deliverables, and click **Approve** or **Request Revisions** with comments.
- **Activity Audit History:** Tracks actions across Web App, Claude MCP (`Claude MCP` badge), and Client Portal (`Client Portal` badge).
- **Official Streamable HTTP MCP Server:** Built with `@modelcontextprotocol/sdk` exposing 12 authenticated tools on `/mcp` and `/mcp/:token`.

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router v7, Lucide React
- **Backend:** Node.js, Express 5, TypeScript, Zod, Helmet, CORS, Express Rate Limit, JWT + bcryptjs
- **Database:** MongoDB Atlas + Mongoose (with optional local `mongodb-memory-server` dev fallback)
- **MCP:** `@modelcontextprotocol/sdk` (`McpServer` + `StreamableHTTPServerTransport`)

---

## Demo Workspace

Demo sample records are seeded only in development when the demo user is absent. Production startup skips demo seeding.

---

## Local Development Setup

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your MONGODB_URI (or set USE_MEMORY_DB=true for offline dev)
npm install
npm run dev
```

Backend runs on `http://localhost:4000` (`/health`, `/api/*`, `/mcp`).

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

### 3. Verify End-to-End MCP & Demo Scenario

With the backend running:

```bash
node scripts/test-mcp.mjs
```

---

## Deployment Guide

### MongoDB Atlas
1. Set `MONGODB_URI` as a secret environment variable on Render.
2. Add the Render service's outbound IP addresses to Atlas Network Access after choosing its region. Avoid opening Atlas to all IP addresses.

### Backend and MCP (Render)
Use the existing Blueprint in `render.yaml` or configure a Web Service with:
- **Root Directory:** `backend`
- **Runtime:** Node.js 26.15.0
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/health`
- Render supplies `PORT`; the service binds to `0.0.0.0`.

Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `MCP_API_KEY`, `FRONTEND_URL`, and `PUBLIC_BACKEND_URL` in Render. Use generated values for the JWT and MCP keys. Set `FRONTEND_URL` to the exact Vercel origin (origins may be comma-separated, with no paths), and `PUBLIC_BACKEND_URL` to the Render service's public origin. Do not enable `USE_MEMORY_DB` in production.

### Frontend (Vercel)
- **Root Directory:** `frontend`
- **Framework Preset:** Vite
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Node.js Version:** 26.x
- **Environment Variable:** `VITE_API_URL=https://<your-render-service>.onrender.com/api`

Replace the Render URL placeholder with the actual service URL before building. SPA rewrites are configured in `frontend/vercel.json`.

---

## Connecting Claude to MCP

See [docs/CLAUDE_MCP_SETUP.md](docs/CLAUDE_MCP_SETUP.md) for exact Claude.ai Custom Connector and Claude Desktop setup instructions.

---

## Deliverables Included

- Full-stack Web App + Streamable HTTP MCP Server (`frontend/`, `backend/`)
- Editable 8-slide Pitch Deck: `RelayDesk_Pitch_Deck.pptx`
- 5-Minute Founder Pitch Script: `docs/FOUNDER_PITCH_SCRIPT.md`
- MCP Setup Guide: `docs/CLAUDE_MCP_SETUP.md`