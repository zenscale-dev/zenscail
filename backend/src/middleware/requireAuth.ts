import type { NextFunction, Request, Response } from "express";
import { verifySession } from "../services/token.service.js";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    req.userId = verifySession(req.cookies?.session ?? "");
    next();
  } catch {
    res.status(401).json({ error: "Not logged in" });
  }
}