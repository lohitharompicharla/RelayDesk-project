import assert from "node:assert/strict";
import { Client } from "../backend/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js";
import { StreamableHTTPClientTransport } from "../backend/node_modules/@modelcontextprotocol/sdk/dist/esm/client/streamableHttp.js";

const BASE_URL = process.env.BASE_URL || "http://localhost:4000";
const MCP_API_KEY = process.env.MCP_API_KEY;
const TEST_EMAIL = process.env.TEST_EMAIL;
const TEST_PASSWORD = process.env.TEST_PASSWORD;

function parseToolText(result) {
  const textItem = result.content?.find((c) => c.type === "text");
  assert.ok(textItem, "Expected text content from MCP tool");
  return JSON.parse(textItem.text);
}

async function main() {
  assert.ok(MCP_API_KEY, "Set MCP_API_KEY before running this integration test");
  assert.ok(TEST_EMAIL, "Set TEST_EMAIL before running this integration test");
  assert.ok(TEST_PASSWORD, "Set TEST_PASSWORD before running this integration test");

  console.log("1. Checking /health...");
  const healthRes = await fetch(`${BASE_URL}/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, "ok");

  console.log("2. Verifying unauthenticated /mcp request is rejected (401)...");
  const unauthRes = await fetch(`${BASE_URL}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
  });
  assert.equal(unauthRes.status, 401);

  console.log("3. Verifying unauthenticated /api/projects request is rejected (401)...");
  const unauthApiRes = await fetch(`${BASE_URL}/api/projects`);
  assert.equal(unauthApiRes.status, 401);

  console.log("4. Connecting official MCP SDK Client via StreamableHTTPClientTransport...");
  const transport = new StreamableHTTPClientTransport(
    new URL(`${BASE_URL}/mcp`),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${MCP_API_KEY}`,
        },
      },
    }
  );
  const mcpClient = new Client({
    name: "relaydesk-e2e-verifier",
    version: "1.0.0",
  });
  await mcpClient.connect(transport);

  const toolsList = await mcpClient.listTools();
  const toolNames = toolsList.tools.map((t) => t.name);
  console.log(`   Connected! Discovered ${toolNames.length} MCP tools:`, toolNames.join(", "));
  for (const required of [
    "create_project",
    "list_projects",
    "update_project",
    "create_task",
    "list_tasks",
    "update_task",
    "create_milestone",
    "create_client",
    "create_client_update",
    "submit_for_approval",
    "record_approval",
    "get_project_summary",
  ]) {
    assert.ok(toolNames.includes(required), `Missing MCP tool: ${required}`);
  }

  console.log("5. Executing Main Demo Scenario via MCP...");
  const createProj = parseToolText(
    await mcpClient.callTool({
      name: "create_project",
      arguments: {
        name: "Corporate Website Redesign",
        clientName: "ABC Technologies",
        deadline: "2027-01-15",
        budget: 75000,
        currency: "INR",
        description:
          "Full corporate website redesign with modern UX, CMS integration, and performance optimization.",
      },
    })
  );
  assert.equal(createProj.success, true);
  const projectId = createProj.data.projectId;
  console.log("   Created project Corporate Website Redesign:", projectId);

  const milestoneTitles = [
    { title: "UI/UX Design", deadline: "2026-12-24" },
    { title: "Frontend Development", deadline: "2027-01-04" },
    { title: "Backend Integration", deadline: "2027-01-10" },
    { title: "Testing and Deployment", deadline: "2027-01-15" },
  ];

  const createdTasks = [];
  for (let i = 0; i < milestoneTitles.length; i++) {
    const ms = milestoneTitles[i];
    const msRes = parseToolText(
      await mcpClient.callTool({
        name: "create_milestone",
        arguments: {
          projectId,
          title: ms.title,
          deadline: ms.deadline,
          order: i + 1,
        },
      })
    );
    assert.equal(msRes.success, true);

    const taskRes = parseToolText(
      await mcpClient.callTool({
        name: "create_task",
        arguments: {
          projectId,
          milestoneId: msRes.data.milestoneId,
          title: `${ms.title} — Primary Deliverable`,
          priority: i === 0 ? "high" : "medium",
          deadline: ms.deadline,
          assignee: "Lohitha Rompicherla",
        },
      })
    );
    assert.equal(taskRes.success, true);
    createdTasks.push(taskRes.data);
  }
  console.log(`   Created 4 milestones and ${createdTasks.length} tasks via MCP.`);

  const updateRes = parseToolText(
    await mcpClient.callTool({
      name: "create_client_update",
      arguments: {
        projectId,
        title: "Kickoff & Milestone Plan Prepared",
        summary:
          "Completed kickoff planning for Corporate Website Redesign with 4 delivery milestones and initial tasks.",
      },
    })
  );
  assert.equal(updateRes.success, true);

  console.log("6. Logging into RelayDesk REST API and simulating manual UI edit...");
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  const detailRes = await fetch(`${BASE_URL}/api/projects/${projectId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(detailRes.status, 200);
  const detail = await detailRes.json();
  assert.equal(detail.milestones.length, 4);
  assert.equal(detail.tasks.length, 4);

  // Manually edit first task status to Completed & change deadline via Dashboard API
  const targetTaskId = createdTasks[0].taskId;
  const patchRes = await fetch(`${BASE_URL}/api/tasks/${targetTaskId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      status: "Completed",
      deadline: "2026-12-22",
    }),
  });
  assert.equal(patchRes.status, 200);

  console.log("7. Retrieving updated project status via MCP get_project_summary...");
  const summaryRes = parseToolText(
    await mcpClient.callTool({
      name: "get_project_summary",
      arguments: { projectName: "Corporate Website Redesign" },
    })
  );
  assert.equal(summaryRes.success, true);
  assert.equal(summaryRes.data.project.completionPercentage, 25);
  assert.equal(summaryRes.data.taskStats.completed, 1);
  const editedTask = summaryRes.data.tasks.find((t) => t.taskId === targetTaskId);
  assert.equal(editedTask.status, "Completed");
  assert.ok(String(editedTask.deadline).startsWith("2026-12-22"));

  console.log("8. Testing Client Approval Portal link & decision...");
  const portalToken = detail.project.portalToken;
  const subApp = parseToolText(
    await mcpClient.callTool({
      name: "submit_for_approval",
      arguments: {
        projectId,
        title: "UI/UX Wireframes Sign-Off",
        summary: "Please review homepage and services page wireframes.",
      },
    })
  );
  assert.equal(subApp.success, true);

  const portalGet = await fetch(`${BASE_URL}/api/portal/${portalToken}`);
  assert.equal(portalGet.status, 200);
  const portalData = await portalGet.json();
  assert.equal(portalData.approvals.length, 1);

  const portalDecide = await fetch(`${BASE_URL}/api/portal/${portalToken}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      approvalId: subApp.data.approvalId,
      decision: "approved",
      clientName: "ABC Tech Stakeholder",
      comment: "Approved! Proceed to frontend build.",
    }),
  });
  assert.equal(portalDecide.status, 200);

  await mcpClient.close();

  console.log("9. Testing Tokenized MCP URL (/mcp/:mcpToken) for Claude.ai Custom Connector...");
  const tokenTransport = new StreamableHTTPClientTransport(
    new URL(`${BASE_URL}/mcp/${MCP_API_KEY}`)
  );
  const tokenClient = new Client({
    name: "relaydesk-token-url-verifier",
    version: "1.0.0",
  });
  await tokenClient.connect(tokenTransport);
  const listed = parseToolText(
    await tokenClient.callTool({ name: "list_projects", arguments: {} })
  );
  assert.equal(listed.success, true);
  assert.ok(listed.data.count >= 4);
  await tokenClient.close();

  console.log("✅ ALL E2E & MCP TWO-WAY DEMO TESTS PASSED!");
}

main().catch((err) => {
  console.error("❌ E2E test failed:", err);
  process.exit(1);
});
