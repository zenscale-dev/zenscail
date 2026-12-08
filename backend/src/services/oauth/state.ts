import crypto from "node:crypto";
import type { Request, Response } from "express";
import { cfg } from "../../config.js";

const COOKIE = "oauth_state";

// Before leaving for Google: make a random value, keep a copy in a cookie, send one along.
export function startState(res: Response): string {
  const state = crypto.randomBytes(32).toString("hex");
  res.cookie(COOKIE, state, { httpOnly: true, sameSite: "lax", secure: cfg.prod, maxAge: 10 * 60 * 1000 });
  return state;
}

// On return: Google echoes the value back. It must match our cookie.
export function checkState(req: Request, res: Response): boolean {
  const expected = req.cookies?.[COOKIE];
  const got = req.query.state;
  res.clearCookie(COOKIE);
  if (typeof expected !== "string" || typeof got !== "string") return false;
  if (expected.length !== got.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got));
}