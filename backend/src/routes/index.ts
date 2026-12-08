import { Router } from "express";
import { authRoutes } from "./auth.routes.js";
import { oauthRoutes } from "./oauth.routes.js";

export const api = Router();
api.use("/auth", authRoutes);
api.use("/auth", oauthRoutes);