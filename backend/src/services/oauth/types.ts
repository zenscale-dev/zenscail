export interface SocialProfile {
  provider: "google" | "github";
  providerId: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  avatarUrl?: string;
}

// An error whose message is safe to show to the user.
export class OAuthError extends Error {}