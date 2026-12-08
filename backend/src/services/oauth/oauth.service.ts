import { User } from "../../models/user.models.js";
import { OAuthError, type SocialProfile } from "./types.js";

export async function signInWithProfile(p: SocialProfile) {
  if (!p.emailVerified) throw new OAuthError("Your email is not verified with the provider");

  // 1. This provider account is already linked to a user: log them in.
  const linked = await User.findOne({
    identities: { $elemMatch: { provider: p.provider, providerId: p.providerId } },
  });
  if (linked) return linked;

  // 2. Someone already has this email.
  const existing = await User.findOne({ email: p.email });
  if (existing) {
    // Created with email + password and never verified: merging would let a squatter keep access.
    if (!existing.emailVerified) {
      throw new OAuthError("An account with this email already exists. Log in with your password.");
    }
    existing.identities.push({ provider: p.provider, providerId: p.providerId });
    existing.name ??= p.name;
    existing.avatarUrl ??= p.avatarUrl;
    await existing.save();
    return existing;
  }

  // 3. Brand new user.
  try {
    return await User.create({
      email: p.email,
      emailVerified: true,
      name: p.name,
      avatarUrl: p.avatarUrl,
      identities: [{ provider: p.provider, providerId: p.providerId }],
    });
  } catch (e: any) {
    if (e.code === 11000) return signInWithProfile(p); // two requests raced; run again
    throw e;
  }
}