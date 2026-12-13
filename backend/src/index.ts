import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { connectDatabase } from "./db/connect.js";
import { ensureDemoSeeded } from "./db/seed.js";
import { apiLimiter, mcpLimiter } from "./middleware/rateLimit.js";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import projectRoutes from "./routes/projects.js";
import taskRoutes from "./routes/tasks.js";
import milestoneRoutes from "./routes/milestones.js";
import clientRoutes from "./routes/clients.js";
import approvalRoutes from "./routes/approvals.js";
import portalRoutes from "./routes/portal.js";
import activityRoutes from "./routes/activity.js";
import settingsRoutes from "./routes/settings.js";
import { handleMcpRequest } from "./mcp/handler.js";

const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

const allowedOrigins = env.frontendUrl
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const apiCors = cors({
  origin: (origin, callback) => {
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      (!env.isProd && /^http:\/\/localhost:\d+$/.test(origin))
    ) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
  credentials: true,
  exposedHeaders: ["Mcp-Session-Id"],
});

// MCP clients authenticate with API keys; retain cross-origin MCP transport support.
const mcpCors = cors({
  origin: true,
  credentials: true,
  exposedHeaders: ["Mcp-Session-Id"],
});

app.use((req, res, next) => {
  const isMcpRoute = req.path === "/mcp" || req.path.startsWith("/mcp/");
  (isMcpRoute ? mcpCors : apiCors)(req, res, next);
});

app.use(express.json({ limit: "2mb" }));

// Health check
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "RelayDesk API & MCP Server",
    timestamp: new Date().toISOString(),
  });
});

// REST API routes
app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/milestones", milestoneRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/approvals", approvalRoutes);
app.use("/api/portal", portalRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/settings", settingsRoutes);

// Official Streamable HTTP MCP Endpoint (Header auth OR tokenized URL auth)
app.all("/mcp", mcpLimiter, handleMcpRequest);
app.all("/mcp/:mcpToken", mcpLimiter, handleMcpRequest);

app.use(errorHandler);

async function bootstrap() {
  const { mode } = await connectDatabase();
  if (!env.isProd) {
    await ensureDemoSeeded();
  }

  app.listen(env.port, "0.0.0.0", () => {
    console.log(
      `[RelayDesk] Server listening on port ${env.port} (DB: ${mode})`
    );
    console.log(`[RelayDesk] Health: http://localhost:${env.port}/health`);
    console.log(`[RelayDesk] MCP Endpoint: http://localhost:${env.port}/mcp`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start RelayDesk backend:", err);
  process.exit(1);
});
