import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User, type IUser } from "../models/User.js";

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

export function signAuthToken(user: IUser): string {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: "7d" }
  );
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const token = authHeader.slice("Bearer ".length).trim();
    const payload = jwt.verify(token, env.jwtSecret) as { sub: string };
    const user = await User.findById(payload.sub);
    if (!user) {
      res.status(401).json({ error: "User session no longer valid" });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired authentication token" });
  }
}

export async function verifyMcpCredential(
  token: string | undefined
): Promise<IUser | null> {
  if (!token) return null;
  const trimmed = token.trim();
  if (!trimmed) return null;

  const user = await User.findOne({ mcpApiKey: trimmed });
  if (user) return user;

  if (env.mcpApiKey && trimmed === env.mcpApiKey) {
    return User.findOne({ role: "owner" });
  }
  return null;
}
