
import { Router } from "express";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/auth.middleware.js";

import {
  dashboard,
  getUsers,
  changeUserStatus,
  getCompanies,
  reviewCompany,
  getJobs,
  changeJobStatus,
  getAuditLogs,
} from "../controllers/admin.controller.js";

const router = Router();

// Every Admin API requires a valid, active, verified Admin account.
router.use(authenticateToken);
router.use(authorizeRoles("admin"));

router.get("/dashboard", dashboard);

router.get("/users", getUsers);
router.patch("/users/:userId/status", changeUserStatus);

router.get("/companies", getCompanies);
router.patch("/companies/:companyId/verification", reviewCompany);

router.get("/jobs", getJobs);
router.patch("/jobs/:jobId/status", changeJobStatus);

router.get("/audit-logs", getAuditLogs);

export default router;
