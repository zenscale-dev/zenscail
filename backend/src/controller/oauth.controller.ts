import type { Request, Response } from "express";
import { cfg } from "../config.js";
import { setSession } from "../services/token.service.js";
import { googleAuthUrl, googleProfile } from "../services/oauth/google.service.js";
import { signInWithProfile } from "../services/oauth/oauth.service.js";
import { checkState, startState } from "../services/oauth/state.js";
import { OAuthError, type SocialProfile } from "../services/oauth/types.js";

export function googleStart(_req: Request, res: Response) {
  res.redirect(googleAuthUrl(startState(res)));
}

// One handler for every provider; only the "get the profile" step differs.
function makeCallback(getProfile: (code: string) => Promise<SocialProfile>) {
  return async (req: Request, res: Response) => {
    const fail = (reason: string) =>
      res.redirect(`${cfg.clientOrigin}/login?error=${encodeURIComponent(reason)}`);

    if (!checkState(req, res)) return fail("Login session expired. Please try again.");
    if (req.query.error) return fail("Login was cancelled.");
    const code = req.query.code;
    if (typeof code !== "string") return fail("Login failed.");

    try {
      const user = await signInWithProfile(await getProfile(code));
      setSession(res, String(user._id));
      res.redirect(cfg.clientOrigin);
    } catch (e) {
      console.error(e);
      fail(e instanceof OAuthError ? e.message : "Login failed. Please try again.");
    }
  };
}

export const googleCallback = makeCallback(googleProfile);