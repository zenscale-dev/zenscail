export interface SocialProfile {
  provider: "google" | "github";
  providerId: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  avatarUrl?: string;
}

export class OAuthError extends Error {}