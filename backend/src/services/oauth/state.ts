import crypto from "node:crypto";
import type { Request, Response } from "express";
import { cfg } from "../../config.js";
const COOKIE = "oauth_state";
export function startState(res: Response): string {
  const state = crypto.randomBytes(32).toString("hex");
  res.cookie(COOKIE, state, { httpOnly: true, sameSite: "lax", secure: cfg.prod, maxAge: 10 * 60 * 1000 });
  return state;
}
export function checkState(req: Request, res: Response): boolean {
  const expected = req.cookies?.[COOKIE];
  const got = req.query.state;
  res.clearCookie(COOKIE);
  if (typeof expected !== "string" || typeof got !== "string") return false;
  if (expected.length !== got.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got));
}