
import { pool } from "../config/db.js";

const PROFILE_COLUMNS = `
  id,
  user_id,
  phone,
  city,
  state,
  headline,
  summary,
  skills,
  experience_years,
  education,
  experience,
  projects,
  certifications,
  linkedin_url,
  github_url,
  portfolio_url,
  created_at,
  updated_at
`;

export async function getJobSeekerProfile(userId) {
  const result = await pool.query(
    `SELECT ${PROFILE_COLUMNS}
     FROM job_seeker_profiles
     WHERE user_id = $1
     LIMIT 1`,
    [userId]
  );

  return result.rows[0] ?? null;
}

export async function upsertJobSeekerProfile(userId, profile) {
  const {
    phone,
    city,
    state,
    headline,
    summary,
    skills,
    experience_years,
    education,
    experience,
    projects,
    certifications,
    linkedin_url,
    github_url,
    portfolio_url,
  } = profile;

  const result = await pool.query(
    `INSERT INTO job_seeker_profiles (
       user_id,
       phone,
       city,
       state,
       headline,
       summary,
       skills,
       experience_years,
       education,
       experience,
       projects,
       certifications,
       linkedin_url,
       github_url,
       portfolio_url
     )
     VALUES (
       $1, $2, $3, $4, $5, $6, $7, $8, $9,
       $10::jsonb, $11::jsonb, $12::jsonb, $13, $14, $15
     )
     ON CONFLICT (user_id)
     DO UPDATE SET
       phone = EXCLUDED.phone,
       city = EXCLUDED.city,
       state = EXCLUDED.state,
       headline = EXCLUDED.headline,
       summary = EXCLUDED.summary,
       skills = EXCLUDED.skills,
       experience_years = EXCLUDED.experience_years,
       education = EXCLUDED.education,
       experience = EXCLUDED.experience,
       projects = EXCLUDED.projects,
       certifications = EXCLUDED.certifications,
       linkedin_url = EXCLUDED.linkedin_url,
       github_url = EXCLUDED.github_url,
       portfolio_url = EXCLUDED.portfolio_url,
       updated_at = NOW()
     RETURNING ${PROFILE_COLUMNS}`,
    [
      userId,
      phone ?? null,
      city ?? null,
      state ?? null,
      headline ?? null,
      summary ?? null,
      skills ?? [],
      experience_years ?? 0,
      education ?? null,
      JSON.stringify(experience ?? []),
      JSON.stringify(projects ?? []),
      JSON.stringify(certifications ?? []),
      linkedin_url ?? null,
      github_url ?? null,
      portfolio_url ?? null,
    ]
  );

  return result.rows[0];
}
