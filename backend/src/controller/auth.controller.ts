import type { Request, Response } from "express";
import { z } from "zod";
import { getProfile, login, register } from "../services/auth.service.js";
import { clearSession, setSession } from "../services/token.service.js";

const registerInput = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(10).max(200),
});
const loginInput = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});

export async function registerUser(req: Request, res: Response) {
  const { email, password } = registerInput.parse(req.body);
  const user = await register(email, password);
  if (!user) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }
  setSession(res, String(user._id));
  res.status(201).json({ id: user._id, email: user.email });
}

export async function loginUser(req: Request, res: Response) {
  const { email, password } = loginInput.parse(req.body);
  const user = await login(email, password);
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  setSession(res, String(user._id));
  res.json({ id: user._id, email: user.email });
}

export function logoutUser(_req: Request, res: Response) {
  clearSession(res);
  res.json({ ok: true });
}

export async function me(req: Request, res: Response) {
  const user = await getProfile(req.userId!);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
}