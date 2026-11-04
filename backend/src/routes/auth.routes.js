
import { Router } from "express";

import {
  register,
  verifyEmail,
  login,
  getMe,
} from "../controllers/auth.controller.js";

import { authenticateToken } from "../middleware/auth.middleware.js";

const router = Router();

// POST /api/auth/register
router.post("/register", register);

// POST /api/auth/verify-email
router.post("/verify-email", verifyEmail);

// POST /api/auth/login
router.post("/login", login);

// GET /api/auth/me
// Returns the authenticated user's complete public profile.
router.get("/me", authenticateToken, getMe);

export default router;
