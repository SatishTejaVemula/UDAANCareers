
import { pool } from "../config/db.js";

// --------------------------------------------------
// COMMON HELPERS
// --------------------------------------------------

function httpError(message, statusCode = 500) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateId(value, label = "ID") {
  if (!/^[1-9]\d*$/.test(String(value))) {
    throw httpError(`Invalid ${label}.`, 400);
  }

  return String(value);
}

function paginationValues(query = {}) {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw httpError(
      "Page must be positive and limit must be between 1 and 100.",
      400
    );
  }

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

async function writeAuditLog(
  client,
  adminId,
  action,
  targetType,
  targetId,
  details = {}
) {
  await client.query(
    `INSERT INTO admin_audit_logs (
       admin_user_id,
       action,
       target_type,
       target_id,
       details
     )
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [
      adminId,
      action,
      targetType,
      targetId,
      JSON.stringify(details),
    ]
  );
}

async function rollbackSafely(client) {
  try {
    await client.query("ROLLBACK");
  } catch (error) {
    console.error("Transaction rollback failed:", error.message);
  }
}

// --------------------------------------------------
// 1. ADMIN DASHBOARD STATISTICS
// --------------------------------------------------

export async function getAdminDashboardStats() {
  const result = await pool.query(`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS total_users,

      (SELECT COUNT(*)::int
       FROM users WHERE role = 'job_seeker') AS total_job_seekers,

      (SELECT COUNT(*)::int
       FROM users WHERE role = 'employer') AS total_employers,

      (SELECT COUNT(*)::int
       FROM users WHERE role = 'admin') AS total_admins,

      (SELECT COUNT(*)::int
       FROM users WHERE is_active = TRUE) AS active_users,

      (SELECT COUNT(*)::int
       FROM users WHERE is_active = FALSE) AS suspended_users,

      (SELECT COUNT(*)::int
       FROM users WHERE is_email_verified = FALSE) AS unverified_users,

      (SELECT COUNT(*)::int FROM companies) AS total_companies,

      (SELECT COUNT(*)::int
       FROM companies
       WHERE verification_status = 'pending') AS pending_companies,

      (SELECT COUNT(*)::int
       FROM companies
       WHERE verification_status = 'verified') AS verified_companies,

      (SELECT COUNT(*)::int
       FROM companies
       WHERE verification_status = 'rejected') AS rejected_companies,

      (SELECT COUNT(*)::int FROM jobs) AS total_jobs,

      (SELECT COUNT(*)::int
       FROM jobs WHERE status = 'published') AS published_jobs,

      (SELECT COUNT(*)::int
       FROM jobs WHERE status = 'draft') AS draft_jobs,

      (SELECT COUNT(*)::int FROM job_applications) AS total_applications,

      (SELECT COUNT(*)::int FROM saved_jobs) AS total_saved_jobs
  `);

  return result.rows[0];
}

// --------------------------------------------------
// 2. LIST AND SEARCH USERS
// --------------------------------------------------

export async function listAdminUsers(query = {}) {
  const { page, limit, offset } = paginationValues(query);

  const search = String(query.search ?? "").trim();
  const role = String(query.role ?? "").trim();
  const status = String(query.status ?? "").trim();

  const values = [];
  const conditions = [];

  if (search) {
    values.push(`%${search}%`);
    const index = values.length;

    conditions.push(
      `(full_name ILIKE $${index}
        OR email ILIKE $${index})`
    );
  }

  if (role) {
    const allowedRoles = [
      "job_seeker",
      "employer",
      "admin",
      "government_editor",
    ];

    if (!allowedRoles.includes(role)) {
      throw httpError("Invalid role filter.", 400);
    }

    values.push(role);
    conditions.push(`role = $${values.length}`);
  }

  if (status) {
    if (!["active", "suspended"].includes(status)) {
      throw httpError("Status must be active or suspended.", 400);
    }

    values.push(status === "active");
    conditions.push(`is_active = $${values.length}`);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM users
     ${whereClause}`,
    values
  );

  const result = await pool.query(
    `SELECT
       id,
       full_name,
       email,
       role,
       is_email_verified,
       is_active,
       login_count,
       last_login_at,
       created_at,
       updated_at
     FROM users
     ${whereClause}
     ORDER BY created_at DESC, id DESC
     LIMIT $${values.length + 1}
     OFFSET $${values.length + 2}`,
    [...values, limit, offset]
  );

  const total = countResult.rows[0].total;

  return {
    users: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// --------------------------------------------------
// 3. ACTIVATE OR SUSPEND USER
// --------------------------------------------------

export async function updateAdminUserStatus(
  adminId,
  targetUserId,
  isActive
) {
  validateId(adminId, "Admin ID");
  validateId(targetUserId, "User ID");

  if (typeof isActive !== "boolean") {
    throw httpError("isActive must be true or false.", 400);
  }

  if (
    String(adminId) === String(targetUserId) &&
    !isActive
  ) {
    throw httpError(
      "You cannot suspend your own Admin account.",
      400
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userResult = await client.query(
      `SELECT
         id,
         full_name,
         email,
         role,
         is_active
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [targetUserId]
    );

    const target = userResult.rows[0];

    if (!target) {
      throw httpError("User not found.", 404);
    }

    if (
      target.role === "admin" &&
      !isActive &&
      target.is_active
    ) {
      const adminCountResult = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM users
         WHERE role = 'admin'
           AND is_active = TRUE`
      );

      if (adminCountResult.rows[0].total <= 1) {
        throw httpError(
          "You cannot suspend the last active Admin account.",
          400
        );
      }
    }

    const updateResult = await client.query(
      `UPDATE users
       SET
         is_active = $2,
         updated_at = NOW()
       WHERE id = $1
       RETURNING
         id,
         full_name,
         email,
         role,
         is_active,
         updated_at`,
      [targetUserId, isActive]
    );

    await writeAuditLog(
      client,
      adminId,
      isActive ? "USER_ACTIVATED" : "USER_SUSPENDED",
      "user",
      targetUserId,
      {
        email: target.email,
        previous_status: target.is_active ? "active" : "suspended",
        new_status: isActive ? "active" : "suspended",
      }
    );

    await client.query("COMMIT");

    return updateResult.rows[0];
  } catch (error) {
    await rollbackSafely(client);
    throw error;
  } finally {
    client.release();
  }
}

// --------------------------------------------------
// 4. LIST ALL COMPANIES
// --------------------------------------------------

export async function listAdminCompanies(query = {}) {
  const { page, limit, offset } = paginationValues(query);

  const search = String(query.search ?? "").trim();
  const status = String(query.status ?? "").trim();

  const values = [];
  const conditions = [];

  if (search) {
    values.push(`%${search}%`);
    const index = values.length;

    conditions.push(
      `(c.name ILIKE $${index}
        OR u.full_name ILIKE $${index}
        OR u.email ILIKE $${index})`
    );
  }

  if (status) {
    const allowedStatuses = ["pending", "verified", "rejected"];

    if (!allowedStatuses.includes(status)) {
      throw httpError(
        "Invalid company verification status.",
        400
      );
    }

    values.push(status);
    conditions.push(
      `c.verification_status = $${values.length}`
    );
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM companies c
     INNER JOIN users u ON u.id = c.owner_user_id
     ${whereClause}`,
    values
  );

  const result = await pool.query(
    `SELECT
       c.id,
       c.owner_user_id,
       c.name,
       c.description,
       c.website,
       c.industry,
       c.city,
       c.state,
       c.verification_status,
       c.verification_reason,
       c.verified_at,
       c.verified_by,
       c.created_at,
       c.updated_at,
       u.full_name AS owner_name,
       u.email AS owner_email,
       u.is_active AS owner_is_active,
       u.is_email_verified AS owner_email_verified
     FROM companies c
     INNER JOIN users u ON u.id = c.owner_user_id
     ${whereClause}
     ORDER BY
       CASE
         WHEN c.verification_status = 'pending' THEN 0
         WHEN c.verification_status = 'verified' THEN 1
         ELSE 2
       END,
       c.created_at DESC,
       c.id DESC
     LIMIT $${values.length + 1}
     OFFSET $${values.length + 2}`,
    [...values, limit, offset]
  );

  const total = countResult.rows[0].total;

  return {
    companies: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// --------------------------------------------------
// 5. APPROVE OR REJECT COMPANY
// --------------------------------------------------

export async function reviewAdminCompany(
  adminId,
  companyId,
  verificationStatus,
  reason
) {
  validateId(adminId, "Admin ID");
  validateId(companyId, "Company ID");

  if (!["verified", "rejected"].includes(verificationStatus)) {
    throw httpError(
      "Verification status must be verified or rejected.",
      400
    );
  }

  const cleanReason = String(reason ?? "").trim();

  if (verificationStatus === "rejected" && !cleanReason) {
    throw httpError(
      "A reason is required when rejecting a company.",
      400
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const companyResult = await client.query(
      `SELECT
         id,
         name,
         owner_user_id,
         verification_status
       FROM companies
       WHERE id = $1
       FOR UPDATE`,
      [companyId]
    );

    const company = companyResult.rows[0];

    if (!company) {
      throw httpError("Company not found.", 404);
    }

    const result = await client.query(
      `UPDATE companies
       SET
         verification_status = $2::varchar,
         verification_reason = $3,
         verified_at = CASE
           WHEN $2::varchar = 'verified' THEN NOW()
           ELSE NULL
         END,
         verified_by = $4,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        companyId,
        verificationStatus,
        cleanReason || null,
        adminId,
      ]
    );

    await writeAuditLog(
      client,
      adminId,
      verificationStatus === "verified"
        ? "COMPANY_APPROVED"
        : "COMPANY_REJECTED",
      "company",
      companyId,
      {
        company_name: company.name,
        owner_user_id: company.owner_user_id,
        previous_status: company.verification_status,
        new_status: verificationStatus,
        reason: cleanReason || null,
      }
    );

    await client.query("COMMIT");

    return result.rows[0];
  } catch (error) {
    await rollbackSafely(client);
    throw error;
  } finally {
    client.release();
  }
}

// --------------------------------------------------
// 6. LIST ALL JOBS
// --------------------------------------------------

export async function listAdminJobs(query = {}) {
  const { page, limit, offset } = paginationValues(query);

  const search = String(query.search ?? "").trim();
  const status = String(query.status ?? "").trim();

  const values = [];
  const conditions = [];

  if (search) {
    values.push(`%${search}%`);
    const index = values.length;

    conditions.push(
      `(j.title ILIKE $${index}
        OR c.name ILIKE $${index}
        OR u.full_name ILIKE $${index}
        OR u.email ILIKE $${index})`
    );
  }

  if (status) {
    const allowedStatuses = [
      "draft",
      "published",
      "closed",
      "suspended",
    ];

    if (!allowedStatuses.includes(status)) {
      throw httpError("Invalid job status filter.", 400);
    }

    values.push(status);
    conditions.push(`j.status = $${values.length}`);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM jobs j
     INNER JOIN companies c ON c.id = j.company_id
     INNER JOIN users u ON u.id = j.posted_by
     ${whereClause}`,
    values
  );

  const result = await pool.query(
    `SELECT
       j.*,
       c.name AS company_name,
       c.verification_status AS company_verification_status,
       u.full_name AS employer_name,
       u.email AS employer_email,
       u.is_active AS employer_is_active
     FROM jobs j
     INNER JOIN companies c ON c.id = j.company_id
     INNER JOIN users u ON u.id = j.posted_by
     ${whereClause}
     ORDER BY j.created_at DESC, j.id DESC
     LIMIT $${values.length + 1}
     OFFSET $${values.length + 2}`,
    [...values, limit, offset]
  );

  const total = countResult.rows[0].total;

  return {
    jobs: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// --------------------------------------------------
// 7. CHANGE JOB STATUS
// --------------------------------------------------

export async function updateAdminJobStatus(
  adminId,
  jobId,
  status
) {
  validateId(adminId, "Admin ID");
  validateId(jobId, "Job ID");

  const allowedStatuses = [
    "draft",
    "published",
    "closed",
    "suspended",
  ];

  if (!allowedStatuses.includes(status)) {
    throw httpError("Invalid job status.", 400);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const jobResult = await client.query(
      `SELECT
         j.id,
         j.title,
         j.status,
         j.company_id,
         j.posted_by,
         c.verification_status,
         u.is_active AS employer_is_active
       FROM jobs j
       INNER JOIN companies c ON c.id = j.company_id
       INNER JOIN users u ON u.id = j.posted_by
       WHERE j.id = $1
       FOR UPDATE OF j, c, u`,
      [jobId]
    );

    const job = jobResult.rows[0];

    if (!job) {
      throw httpError("Job not found.", 404);
    }

    if (status === "published") {
      if (job.verification_status !== "verified") {
        throw httpError(
          "This job cannot be published because its company is not verified.",
          403
        );
      }

      if (!job.employer_is_active) {
        throw httpError(
          "This job cannot be published because the employer account is inactive.",
          403
        );
      }
    }

    // Explicit casts prevent PostgreSQL from inferring
    // conflicting types for the repeated status parameter.
    const result = await client.query(
      `UPDATE jobs
       SET
         status = $2::varchar,
         published_at = CASE
           WHEN $2::varchar = 'published'
             THEN COALESCE(published_at, NOW())
           ELSE published_at
         END,
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [jobId, status]
    );

    await writeAuditLog(
      client,
      adminId,
      "JOB_STATUS_CHANGED",
      "job",
      jobId,
      {
        job_title: job.title,
        company_id: job.company_id,
        previous_status: job.status,
        new_status: status,
      }
    );

    await client.query("COMMIT");

    return result.rows[0];
  } catch (error) {
    await rollbackSafely(client);
    throw error;
  } finally {
    client.release();
  }
}

// --------------------------------------------------
// 8. ADMIN AUDIT LOGS
// --------------------------------------------------

export async function getAdminAuditLogs(query = {}) {
  const { page, limit, offset } = paginationValues(query);

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM admin_audit_logs`
  );

  const result = await pool.query(
    `SELECT
       l.id,
       l.admin_user_id,
       l.action,
       l.target_type,
       l.target_id,
       l.details,
       l.created_at,
       u.full_name AS admin_name,
       u.email AS admin_email
     FROM admin_audit_logs l
     LEFT JOIN users u ON u.id = l.admin_user_id
     ORDER BY l.created_at DESC, l.id DESC
     LIMIT $1
     OFFSET $2`,
    [limit, offset]
  );

  const total = countResult.rows[0].total;

  return {
    logs: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
