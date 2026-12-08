import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Response } from "express";
import { cfg } from "../config.js";

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const checkPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

const signSession = (userId: string) => jwt.sign({ sub: userId }, cfg.jwtSecret, { expiresIn: "7d" });

// Throws if the token is invalid or expired.
export function verifySession(token: string): string {
  const payload = jwt.verify(token, cfg.jwtSecret) as jwt.JwtPayload;
  return String(payload.sub);
}

const cookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read it
  sameSite: "lax" as const,
  secure: cfg.prod,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const setSession = (res: Response, userId: string) =>
  res.cookie("session", signSession(userId), cookieOptions);

export const clearSession = (res: Response) => res.clearCookie("session");