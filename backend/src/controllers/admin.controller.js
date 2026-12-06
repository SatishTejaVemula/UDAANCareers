
import {
  getAdminDashboardStats,
  listAdminUsers,
  updateAdminUserStatus,
  listAdminCompanies,
  reviewAdminCompany,
  listAdminJobs,
  updateAdminJobStatus,
  getAdminAuditLogs,
} from "../services/admin.service.js";

function validId(value) {
  return /^[1-9]\d*$/.test(String(value));
}

export async function dashboard(req, res, next) {
  try {
    const stats = await getAdminDashboardStats();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

export async function getUsers(req, res, next) {
  try {
    const result = await listAdminUsers(req.query);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function changeUserStatus(req, res, next) {
  try {
    const { userId } = req.params;
    const { is_active } = req.body ?? {};

    if (!validId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "is_active must be true or false.",
      });
    }

    const user = await updateAdminUserStatus(
      req.user.id,
      userId,
      is_active
    );

    return res.json({
      success: true,
      message: is_active
        ? "User account activated successfully."
        : "User account suspended successfully.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCompanies(req, res, next) {
  try {
    const result = await listAdminCompanies(req.query);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function reviewCompany(req, res, next) {
  try {
    const { companyId } = req.params;
    const { verification_status, reason } = req.body ?? {};

    if (!validId(companyId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
    }

    if (!["verified", "rejected"].includes(verification_status)) {
      return res.status(400).json({
        success: false,
        message: "verification_status must be verified or rejected.",
      });
    }

    if (
      reason !== undefined &&
      (typeof reason !== "string" || reason.length > 2000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Reason must be a string up to 2000 characters.",
      });
    }

    if (
      verification_status === "rejected" &&
      !String(reason ?? "").trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "A reason is required when rejecting a company.",
      });
    }

    const company = await reviewAdminCompany(
      req.user.id,
      companyId,
      verification_status,
      String(reason ?? "").trim()
    );

    return res.json({
      success: true,
      message:
        verification_status === "verified"
          ? "Company approved successfully."
          : "Company rejected successfully.",
      data: company,
    });
  } catch (error) {
    next(error);
  }
}

export async function getJobs(req, res, next) {
  try {
    const result = await listAdminJobs(req.query);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function changeJobStatus(req, res, next) {
  try {
    const { jobId } = req.params;
    const { status } = req.body ?? {};

    if (!validId(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
    }

    if (!["draft", "published", "closed", "suspended"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job status.",
      });
    }

    const job = await updateAdminJobStatus(
      req.user.id,
      jobId,
      status
    );

    return res.json({
      success: true,
      message: "Job status updated successfully.",
      data: job,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const result = await getAdminAuditLogs(req.query);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
