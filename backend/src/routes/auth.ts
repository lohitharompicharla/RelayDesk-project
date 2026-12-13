import crypto from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User, type IUser } from "../models/User.js";
import {
  requireAuth,
  signAuthToken,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  agencyName: z.string().min(2),
});

function sanitizeUser(user: IUser) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    agencyName: user.agencyName,
    title: user.title,
    avatarColor: user.avatarColor,
  };
}

router.post("/login", authLimiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = signAuthToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

router.post("/register", authLimiter, async (req, res) => {
  const data = registerSchema.parse(req.body);
  const existing = await User.findOne({
    email: data.email.toLowerCase().trim(),
  });
  if (existing) {
    res.status(409).json({ error: "An account with this email already exists" });
    return;
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await User.create({
    name: data.name.trim(),
    email: data.email.toLowerCase().trim(),
    passwordHash,
    role: "owner",
    agencyName: data.agencyName.trim(),
    mcpApiKey: `rd_mcp_${crypto.randomBytes(20).toString("hex")}`,
  });

  const token = signAuthToken(user);
  res.status(201).json({ token, user: sanitizeUser(user) });
});

router.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ user: sanitizeUser(req.user!) });
});

export default router;
