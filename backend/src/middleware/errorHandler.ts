import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ServiceError } from "../services/clientService.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ServiceError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed",
      details: err.errors.map((e) => ({
        path: e.path.join("."),
        message: e.message,
      })),
    });
    return;
  }

  console.error("[API Error]", err);
  res.status(500).json({
    error: "Internal server error",
  });
}
