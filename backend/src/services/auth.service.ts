import { User } from "../models/user.models.js";
import { checkPassword, hashPassword } from "./token.service.js";

// Returns null if the email is already registered.
export async function register(email: string, password: string) {
  try {
    return await User.create({ email, passwordHash: await hashPassword(password) });
  } catch (e: any) {
    if (e.code === 11000) return null; // duplicate key
    throw e;
  }
}

// Returns null for a wrong email or a wrong password (same result on purpose).
export async function login(email: string, password: string) {
  const user = await User.findOne({ email });
  const ok = user?.passwordHash ? await checkPassword(password, user.passwordHash) : false;
  return ok ? user : null;
}

export const getProfile = (id: string) => User.findById(id).select("email name avatarUrl timezone");