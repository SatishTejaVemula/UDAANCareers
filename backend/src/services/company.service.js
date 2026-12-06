import { pool } from "../config/db.js";

const COMPANY_FIELDS = `
  id,
  owner_user_id,
  name,
  description,
  website,
  industry,
  city,
  state,
  verification_status,
  created_at,
  updated_at
`;

export async function createCompany(ownerUserId, data) {
  const result = await pool.query(
    `INSERT INTO companies (
       owner_user_id,
       name,
       description,
       website,
       industry,
       city,
       state
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${COMPANY_FIELDS}`,
    [
      ownerUserId,
      data.name.trim(),
      data.description ?? null,
      data.website ?? null,
      data.industry ?? null,
      data.city ?? null,
      data.state ?? null,
    ]
  );

  return result.rows[0];
}

export async function getMyCompanies(ownerUserId) {
  const result = await pool.query(
    `SELECT ${COMPANY_FIELDS}
     FROM companies
     WHERE owner_user_id = $1
     ORDER BY created_at DESC`,
    [ownerUserId]
  );

  return result.rows;
}


export async function updateMyCompany(ownerUserId, companyId, data) {
  const result = await pool.query(
    `UPDATE companies
     SET
       verification_status = CASE
         WHEN name IS DISTINCT FROM $3
           OR description IS DISTINCT FROM $4
           OR website IS DISTINCT FROM $5
           OR industry IS DISTINCT FROM $6
           OR city IS DISTINCT FROM $7
           OR state IS DISTINCT FROM $8
         THEN 'pending'
         ELSE verification_status
       END,

       verification_reason = CASE
         WHEN name IS DISTINCT FROM $3
           OR description IS DISTINCT FROM $4
           OR website IS DISTINCT FROM $5
           OR industry IS DISTINCT FROM $6
           OR city IS DISTINCT FROM $7
           OR state IS DISTINCT FROM $8
         THEN NULL
         ELSE verification_reason
       END,

       verified_at = CASE
         WHEN name IS DISTINCT FROM $3
           OR description IS DISTINCT FROM $4
           OR website IS DISTINCT FROM $5
           OR industry IS DISTINCT FROM $6
           OR city IS DISTINCT FROM $7
           OR state IS DISTINCT FROM $8
         THEN NULL
         ELSE verified_at
       END,

       verified_by = CASE
         WHEN name IS DISTINCT FROM $3
           OR description IS DISTINCT FROM $4
           OR website IS DISTINCT FROM $5
           OR industry IS DISTINCT FROM $6
           OR city IS DISTINCT FROM $7
           OR state IS DISTINCT FROM $8
         THEN NULL
         ELSE verified_by
       END,

       name = $3,
       description = $4,
       website = $5,
       industry = $6,
       city = $7,
       state = $8,
       updated_at = NOW()

     WHERE id = $1
       AND owner_user_id = $2

     RETURNING ${COMPANY_FIELDS}, verification_reason, verified_at, verified_by`,
    [
      companyId,
      ownerUserId,
      data.name.trim(),
      data.description ?? null,
      data.website ?? null,
      data.industry ?? null,
      data.city ?? null,
      data.state ?? null,
    ]
  );

  return result.rows[0] ?? null;
}



export async function updateCompanyVerification(companyId, status) {
  const result = await pool.query(
    `UPDATE companies
     SET verification_status = $2,
         updated_at = NOW()
     WHERE id = $1
     RETURNING ${COMPANY_FIELDS}`,
    [companyId, status]
  );

  return result.rows[0] ?? null;
}
