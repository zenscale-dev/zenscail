import { cfg } from "../../config.js";
import type { SocialProfile } from "./types.js";

const redirectUri = `${cfg.apiBaseUrl}/api/auth/google/callback`;

export function googleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: cfg.google.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile", // identity only; Gmail/Calendar is a separate consent later
    state,
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export async function googleProfile(code: string): Promise<SocialProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: cfg.google.clientId,
      client_secret: cfg.google.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) throw new Error(`Google token exchange failed: ${tokenRes.status}`);
  const { access_token } = (await tokenRes.json()) as { access_token: string };

  const infoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!infoRes.ok) throw new Error(`Google userinfo failed: ${infoRes.status}`);
  const info = (await infoRes.json()) as {
    sub: string; email: string; email_verified: boolean; name?: string; picture?: string;
  };

  return {
    provider: "google",
    providerId: info.sub, // permanent id; emails can change
    email: info.email.toLowerCase(),
    emailVerified: info.email_verified === true,
    name: info.name,
    avatarUrl: info.picture,
  };
}