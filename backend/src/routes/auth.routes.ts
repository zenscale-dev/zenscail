import { Router } from "express";
import { loginUser, logoutUser, me, registerUser } from "../controller/auth.controller.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const authRoutes = Router();

authRoutes.post("/register", registerUser);
authRoutes.post("/login", loginUser);
authRoutes.post("/logout", logoutUser);
authRoutes.get("/me", requireAuth, me);