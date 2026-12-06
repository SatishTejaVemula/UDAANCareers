import { Router } from "express";
import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

import {
  getSavedJobs,
  saveJob,
  removeSavedJob,
  getApplications,
  confirmApplication,
  updateApplicationStatus,
} from "../controllers/career.controller.js";

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles("job_seeker"));

router.get("/saved", getSavedJobs);
router.post("/saved/:jobId", saveJob);
router.delete("/saved/:jobId", removeSavedJob);

router.get("/applications", getApplications);
router.post("/applications/:jobId/confirm", confirmApplication);
router.patch("/applications/:applicationId", updateApplicationStatus);

export default router;