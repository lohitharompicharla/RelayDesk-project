import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { verifyMcpCredential } from "../middleware/auth.js";
import { createRelayDeskMcpServer } from "./server.js";

interface McpSession {
  transport: StreamableHTTPServerTransport;
  userId: string;
}

const sessions = new Map<string, McpSession>();

function extractMcpToken(req: Request): string | undefined {
  if (req.params?.mcpToken) {
    return Array.isArray(req.params.mcpToken)
      ? req.params.mcpToken[0]
      : req.params.mcpToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice("Bearer ".length).trim();
  }
  const apiKeyHeader = req.headers["x-api-key"];
  if (typeof apiKeyHeader === "string" && apiKeyHeader.trim()) {
    return apiKeyHeader.trim();
  }
  if (typeof req.query.token === "string" && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return undefined;
}

export async function handleMcpRequest(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const token = extractMcpToken(req);
    const user = await verifyMcpCredential(token);
    if (!user) {
      res.status(401).json({
        jsonrpc: "2.0",
        error: {
          code: -32001,
          message:
            "Unauthorized: Valid MCP API key required via Authorization Bearer header or tokenized MCP URL.",
        },
        id: null,
      });
      return;
    }

    const sessionId = req.headers["mcp-session-id"] as string | undefined;

    if (sessionId && sessions.has(sessionId)) {
      const existing = sessions.get(sessionId)!;
      if (existing.userId !== String(user._id)) {
        res.status(403).json({
          jsonrpc: "2.0",
          error: { code: -32003, message: "Forbidden session access" },
          id: null,
        });
        return;
      }
      await existing.transport.handleRequest(req, res, req.body);
      return;
    }

    if (req.method === "POST" && !sessionId && isInitializeRequest(req.body)) {
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (newSessionId) => {
          sessions.set(newSessionId, {
            transport,
            userId: String(user._id),
          });
        },
      });

      transport.onclose = () => {
        if (transport.sessionId) {
          sessions.delete(transport.sessionId);
        }
      };

      const server = createRelayDeskMcpServer(user);
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
      return;
    }

    // Support stateless one-shot tool calls when client doesn't manage sessions
    if (req.method === "POST" && !sessionId) {
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });
      const server = createRelayDeskMcpServer(user);
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
      res.on("close", () => {
        void server.close();
      });
      return;
    }

    if (sessionId && !sessions.has(sessionId)) {
      res.status(404).json({
        jsonrpc: "2.0",
        error: {
          code: -32001,
          message: "Session not found or expired. Please re-initialize MCP.",
        },
        id: null,
      });
      return;
    }

    res.status(400).json({
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message: "Bad Request: Missing valid MCP session or initialize payload.",
      },
      id: null,
    });
  } catch (error) {
    console.error("[MCP Error]", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal MCP server error" },
        id: null,
      });
    }
  }
}
