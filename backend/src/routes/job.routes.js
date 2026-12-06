
import { Router } from "express";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

import {
  createJob,
  getMyJobs,
  getPublicJobs,
  publishJobController,
  getJobById,
} from "../controllers/job.controller.js";

const router = Router();

// Public job listing
router.get("/", getPublicJobs);

// Employer's private jobs — register before /:id
router.get(
  "/my-jobs",
  authenticateToken,
  authorizeRoles("employer"),
  getMyJobs
);

// Public individual published job details
router.get("/:id", getJobById);

// Employer-only operations
router.post(
  "/",
  authenticateToken,
  authorizeRoles("employer"),
  createJob
);

router.post(
  "/:id/publish",
  authenticateToken,
  authorizeRoles("employer"),
  publishJobController
);

export default router;
