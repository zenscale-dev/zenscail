import { Router } from "express";
import { googleCallback, googleStart } from "../controller/oauth.controller.js";

export const oauthRoutes = Router();

oauthRoutes.get("/google", googleStart);
oauthRoutes.get("/google/callback", googleCallback);