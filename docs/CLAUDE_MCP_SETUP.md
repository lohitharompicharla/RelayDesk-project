# Connecting Claude to RelayDesk MCP Server

RelayDesk exposes a genuine **Model Context Protocol (MCP)** server built with the official `@modelcontextprotocol/sdk` using **Streamable HTTP transport**.

---

## 1. Prerequisites

1. Deploy or run the RelayDesk backend (e.g. `https://your-relaydesk-api.onrender.com`).
2. Sign in to the RelayDesk dashboard (`demo@relaydesk.io` / `RelayDesk2026!`).
3. Navigate to **Settings** in the left sidebar to view and copy your:
   - **Tokenized Connector URL**: `https://<backend-domain>/mcp/<your-mcp-api-key>`
   - **Standard MCP Endpoint**: `https://<backend-domain>/mcp`
   - **MCP API Key**: `rd_mcp_...`

---

## 2. Option A: Connect via Claude.ai (Web / Mobile Custom Connector)

1. Open [claude.ai](https://claude.ai) and sign in.
2. Go to **Settings → Connectors** (or **Customize → Connectors**).
3. Click **Add Custom Connector**.
4. Enter:
   - **Name**: `RelayDesk`
   - **Remote MCP Server URL**: Paste your **Token-Authenticated URL** from RelayDesk Settings:
     `https://<your-backend-domain>/mcp/<your-mcp-api-key>`
5. Save and enable the connector in your Claude chat.

---

## 3. Option B: Connect via Claude Desktop (`claude_desktop_config.json`)

Edit your Claude Desktop configuration file:
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

Add the following entry (replacing the URL and API key with your values from Settings):

```json
{
  "mcpServers": {
    "relaydesk": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://<your-backend-domain>/mcp",
        "--header",
        "Authorization: Bearer <your-mcp-api-key>"
      ]
    }
  }
}
```

Restart Claude Desktop. You will see **12 RelayDesk MCP tools** available in the tools menu.

---

## 4. Available MCP Tools (12)

1. `create_client` — Create a new client organization and contact record
2. `create_project` — Create a project (accepts `clientId` or `clientName`)
3. `list_projects` — List projects with status/client/search filters
4. `update_project` — Update project status, deadline, budget, or team members
5. `create_milestone` — Create a milestone linked to a project
6. `create_task` — Create a task under a project/milestone with priority and deadline
7. `list_tasks` — List and filter tasks by project, milestone, status, or priority
8. `update_task` — Update task status, deadline, priority, or assignee
9. `create_client_update` — Store a structured client progress update
10. `submit_for_approval` — Submit a deliverable for sign-off in the Client Approval Portal
11. `record_approval` — Record client approval or revision decision
12. `get_project_summary` — Retrieve live project progress, milestones, tasks, approvals, and activity

---

## 5. Verification Demo Prompt

Paste this prompt into Claude after connecting RelayDesk:

> Create a new project for ABC Technologies called Corporate Website Redesign.
> Set the deadline to January 15, 2027 and budget to ₹75,000.
> Create these milestones:
> 1. UI/UX Design
> 2. Frontend Development
> 3. Backend Integration
> 4. Testing and Deployment
> Create appropriate tasks under each milestone, assign priorities and deadlines, and prepare a client progress update.

Then open RelayDesk, edit one task status or deadline in the Kanban board, return to Claude, and ask:

> Show me the latest status of the Corporate Website Redesign project.
