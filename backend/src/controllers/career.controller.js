import { pool } from "../config/db.js";

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function sendError(res, status, message) {
  return res.status(status).json({
    success: false,
    message,
  });
}

// GET /api/career/saved
export async function getSavedJobs(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
         s.id AS saved_id,
         s.created_at AS saved_at,
         j.id,
         j.title,
         j.description,
         j.job_type,
         j.sector,
         j.category,
         j.location,
         j.state,
         j.is_remote,
         j.salary_min,
         j.salary_max,
         j.eligibility,
         j.application_url,
         j.required_skills,
         j.application_deadline,
         j.created_at,
         c.name AS company_name
       FROM saved_jobs s
       INNER JOIN jobs j ON j.id = s.job_id
       INNER JOIN companies c ON c.id = j.company_id
       WHERE s.user_id = $1
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );

    return res.json({
      success: true,
      data: { jobs: result.rows },
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/career/saved/:jobId
export async function saveJob(req, res, next) {
  try {
    const jobId = validId(req.params.jobId);
    if (!jobId) return sendError(res, 400, "Invalid job ID.");

    const job = await pool.query(
      `SELECT id
       FROM jobs
       WHERE id = $1 AND status = 'published'`,
      [jobId]
    );

    if (job.rows.length === 0) {
      return sendError(res, 404, "Published job not found.");
    }

    await pool.query(
      `INSERT INTO saved_jobs (user_id, job_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, job_id) DO NOTHING`,
      [req.user.id, jobId]
    );

    return res.status(200).json({
      success: true,
      message: "Job saved successfully.",
    });
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/career/saved/:jobId
export async function removeSavedJob(req, res, next) {
  try {
    const jobId = validId(req.params.jobId);
    if (!jobId) return sendError(res, 400, "Invalid job ID.");

    await pool.query(
      `DELETE FROM saved_jobs
       WHERE user_id = $1 AND job_id = $2`,
      [req.user.id, jobId]
    );

    return res.json({
      success: true,
      message: "Saved job removed.",
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/career/applications
export async function getApplications(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT
     a.id AS id,
     a.id AS application_id,
     a.job_id,
     a.application_url,
     a.status,
     a.applied_at,
     a.updated_at,
     j.title,
     j.company_id,
     j.location,
     j.state,
     j.job_type,
     j.sector,
     c.name AS company_name
   FROM job_applications a
   INNER JOIN jobs j ON j.id = a.job_id
   INNER JOIN companies c ON c.id = j.company_id
   WHERE a.user_id = $1
   ORDER BY a.applied_at DESC`,
      [req.user.id]
    );

    return res.json({
      success: true,
      data: { applications: result.rows },
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/career/applications/:jobId/confirm
export async function confirmApplication(req, res, next) {
  try {
    const jobId = validId(req.params.jobId);

    if (!jobId) {
      return sendError(res, 400, "Invalid job ID.");
    }

    if (req.body?.confirmed !== true) {
      return sendError(
        res,
        400,
        "You must confirm that you completed the external application."
      );
    }

    const jobResult = await pool.query(
      `SELECT id, application_url
       FROM jobs
       WHERE id = $1
       AND status = 'published'`,
      [jobId]
    );

    if (jobResult.rows.length === 0) {
      return sendError(res, 404, "Published job not found.");
    }

    const applicationUrl = jobResult.rows[0].application_url;

    if (!applicationUrl) {
      return sendError(
        res,
        400,
        "This job does not have an external application URL."
      );
    }

    const result = await pool.query(
      `INSERT INTO job_applications (
         user_id,
         job_id,
         application_url,
         status,
         applied_at
       )
       VALUES ($1, $2, $3, 'APPLIED', NOW())

       ON CONFLICT (user_id, job_id)
       DO UPDATE SET
         application_url = EXCLUDED.application_url,
         status = 'APPLIED',
         applied_at = NOW(),
         updated_at = NOW()

       RETURNING *`,
      [req.user.id, jobId, applicationUrl]
    );

    return res.status(201).json({
      success: true,
      message: "Your application has been recorded.",
      data: {
        application: result.rows[0],
      },
    });
  } catch (error) {
    return next(error);
  }
}

// PATCH /api/career/applications/:applicationId
export async function updateApplicationStatus(req, res, next) {
  try {
    const applicationId = validId(req.params.applicationId);
    if (!applicationId) {
      return sendError(res, 400, "Invalid application ID.");
    }

    const allowedStatuses = [
      "APPLIED",
      "INTERVIEW",
      "OFFER",
      "REJECTED",
      "WITHDRAWN",
    ];

    const status = String(req.body?.status || "").toUpperCase();

    if (!allowedStatuses.includes(status)) {
      return sendError(res, 400, "Invalid application status.");
    }

    const result = await pool.query(
      `UPDATE job_applications
       SET status = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING *`,
      [status, applicationId, req.user.id]
    );

    if (result.rows.length === 0) {
      return sendError(res, 404, "Application not found.");
    }

    return res.json({
      success: true,
      message: "Application status updated.",
      data: { application: result.rows[0] },
    });
  } catch (error) {
    return next(error);
  }
}