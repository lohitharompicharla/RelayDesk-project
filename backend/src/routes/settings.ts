import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import { User } from "../models/User.js";

const router = Router();
router.use(requireAuth);

const profileSchema = z.object({
  name: z.string().min(2).optional(),
  agencyName: z.string().min(2).optional(),
  title: z.string().min(2).optional(),
});

router.get("/", async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const publicBase = env.publicBackendUrl.replace(/\/$/, "");

  res.json({
    profile: {
      name: user.name,
      email: user.email,
      agencyName: user.agencyName,
      title: user.title,
      role: user.role,
    },
    mcp: {
      endpoint: `${publicBase}/mcp`,
      tokenEndpoint: `${publicBase}/mcp/${user.mcpApiKey}`,
      apiKey: user.mcpApiKey,
      transport: "Streamable HTTP",
      sdkPackage: "@modelcontextprotocol/sdk",
    },
  });
});

router.patch("/profile", async (req: AuthenticatedRequest, res) => {
  const data = profileSchema.parse(req.body);
  const updated = await User.findByIdAndUpdate(
    req.user!._id,
    { $set: data },
    { new: true }
  );
  res.json({
    profile: {
      name: updated!.name,
      email: updated!.email,
      agencyName: updated!.agencyName,
      title: updated!.title,
      role: updated!.role,
    },
  });
});

router.post("/mcp-key/rotate", async (req: AuthenticatedRequest, res) => {
  const newKey = `rd_mcp_${crypto.randomBytes(20).toString("hex")}`;
  const updated = await User.findByIdAndUpdate(
    req.user!._id,
    { $set: { mcpApiKey: newKey } },
    { new: true }
  );

  const publicBase = env.publicBackendUrl.replace(/\/$/, "");
  res.json({
    apiKey: updated!.mcpApiKey,
    endpoint: `${publicBase}/mcp`,
    tokenEndpoint: `${publicBase}/mcp/${updated!.mcpApiKey}`,
  });
});

export default router;
