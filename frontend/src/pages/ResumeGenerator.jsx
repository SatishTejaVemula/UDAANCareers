
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

import "./JobSeekerDashboard.css";
import "./ResumeGenerator.css";

const NAVIGATION_ITEMS = [
  { label: "Overview", path: "/job-seeker/dashboard", icon: "grid" },
  { label: "Find Jobs", path: "/jobs", icon: "search" },
  { label: "My Profile", path: "/profile", icon: "user" },
  { label: "Saved Jobs", path: "/saved-jobs", icon: "bookmark" },
  { label: "My Applications", path: "/my-applications", icon: "briefcase" },
  { label: "Resume Generator", path: "/resume-generator", icon: "file-text" },
];

const ICON_PATHS = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21a7 7 0 0 1 14 0" />
    </>
  ),
  bookmark: <path d="M6 4h12v17l-6-4-6 4z" />,
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V4h8v3M3 12h18" />
    </>
  ),
  "file-text": (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </>
  ),
  logout: <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />,
};

function Icon({ name }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name] || ICON_PATHS.grid}
    </svg>
  );
}

function unwrap(response) {
  let data = response?.data ?? response;

  if (data?.data) data = data.data;

  return data;
}

function normalizeSkills(value) {
  if (Array.isArray(value)) {
    return value
      .map((skill) => {
        if (typeof skill === "string") return skill.trim();
        return skill?.name?.trim() || "";
      })
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
  }

  return [];
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function safeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
}

function getCompanyName(job) {
  if (typeof job?.company_name === "string") return job.company_name;
  if (typeof job?.company === "string") return job.company;
  if (typeof job?.company?.name === "string") return job.company.name;
  return "";
}

// Convert text into searchable words.
function getKeywords(value) {
  return safeText(value)
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

// Check whether a skill appears in the selected job information.
function isRelevantSkill(skill, jobText) {
  const normalizedSkill = skill.toLowerCase().trim();

  if (!normalizedSkill || !jobText) return false;

  return jobText.includes(normalizedSkill);
}

// Calculate how relevant a profile entry is to the selected job.
function calculateRelevance(entry, jobKeywords) {
  const searchableText = [
    entry?.job_title,
    entry?.title,
    entry?.name,
    entry?.company,
    entry?.description,
    entry?.technologies,
    entry?.location,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (!searchableText) return 0;

  let score = 0;

  jobKeywords.forEach((keyword) => {
    if (searchableText.includes(keyword)) {
      score += keyword.length > 5 ? 2 : 1;
    }
  });

  return score;
}

function getExperienceTitle(experience) {
  return (
    experience?.job_title ||
    experience?.title ||
    "Position"
  );
}

function getProjectTechnologies(project) {
  if (Array.isArray(project?.technologies)) {
    return project.technologies.join(", ");
  }

  return project?.technologies || "";
}

export default function ResumeGenerator() {
  const { token, user, logout } = useAuth();
  const [searchParams] = useSearchParams();

  const jobId = searchParams.get("jobId");

  const [profile, setProfile] = useState(null);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileHeadline, setProfileHeadline] = useState("");

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const profileResponse = await apiRequest("/profiles/me", { token });
        const profileData = unwrap(profileResponse);
        const actualProfile = profileData?.profile || profileData;

        if (!actualProfile) {
          throw new Error("Your profile could not be loaded.");
        }

        let jobData = null;

        if (jobId) {
          const jobResponse = await apiRequest(`/jobs/${jobId}`);
          const responseData = unwrap(jobResponse);

          jobData = responseData?.job || responseData;

          if (!jobData || jobData.success === false || !jobData.id) {
            throw new Error("The selected job could not be found.");
          }
        }

        if (!active) return;

        setProfile(actualProfile);
        setProfileHeadline(actualProfile?.headline || "");
        setJob(jobData);
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to prepare your resume.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (!token) {
      setError("Please sign in to generate your resume.");
      setLoading(false);
    } else {
      loadData();
    }

    return () => {
      active = false;
    };
  }, [token, jobId]);

  const userSkills = useMemo(
    () => normalizeSkills(profile?.skills),
    [profile]
  );

  const requiredSkills = useMemo(
    () => normalizeSkills(job?.required_skills),
    [job]
  );

  // Combine the job description and other job details for matching.
  const jobText = useMemo(() => {
    if (!job) return "";

    return [
      job.title,
      job.description,
      job.eligibility,
      job.category,
      job.sector,
      job.job_type,
      requiredSkills.join(" "),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }, [job, requiredSkills]);

  const jobKeywords = useMemo(
    () => [...new Set(getKeywords(jobText))],
    [jobText]
  );

  // Prioritize skills that match the job description and required skills.
  const skillAnalysis = useMemo(() => {
    const matchedRequiredSkills = requiredSkills.filter((skill) =>
      userSkills.some(
        (userSkill) =>
          userSkill.toLowerCase() === skill.toLowerCase()
      )
    );

    const missingRequiredSkills = requiredSkills.filter(
      (skill) =>
        !userSkills.some(
          (userSkill) =>
            userSkill.toLowerCase() === skill.toLowerCase()
        )
    );

    const relevantProfileSkills = userSkills.filter((skill) =>
      isRelevantSkill(skill, jobText)
    );

    const otherProfileSkills = userSkills.filter(
      (skill) => !relevantProfileSkills.includes(skill)
    );

    const percentage = requiredSkills.length
      ? Math.round(
          (matchedRequiredSkills.length / requiredSkills.length) * 100
        )
      : 0;

    return {
      matchedRequiredSkills,
      missingRequiredSkills,
      relevantProfileSkills,
      otherProfileSkills,
      percentage,
    };
  }, [userSkills, requiredSkills, jobText]);

  // Sort experience and projects by relevance to the selected job.
  const experiences = useMemo(() => {
    const entries = asArray(profile?.experience);

    if (!job) return entries;

    return [...entries].sort(
      (a, b) =>
        calculateRelevance(b, jobKeywords) -
        calculateRelevance(a, jobKeywords)
    );
  }, [profile, job, jobKeywords]);

  const projects = useMemo(() => {
    const entries = asArray(profile?.projects);

    if (!job) return entries;

    return [...entries].sort(
      (a, b) =>
        calculateRelevance(
          {
            ...a,
            technologies: getProjectTechnologies(a),
          },
          jobKeywords
        ) -
        calculateRelevance(
          {
            ...b,
            technologies: getProjectTechnologies(b),
          },
          jobKeywords
        )
    ).reverse();
  }, [profile, job, jobKeywords]);

  const certifications = asArray(profile?.certifications);

  const fullName =
    user?.full_name ||
    user?.fullName ||
    user?.name ||
    profile?.name ||
    "Your Name";

  const email = user?.email || profile?.email || "";
  const phone = profile?.phone || "";
  const city = [profile?.city, profile?.state].filter(Boolean).join(", ");

  const companyName = getCompanyName(job);

  // Tailor the summary using only actual profile information.
  const tailoredSummary = useMemo(() => {
    const originalSummary =
      safeText(profile?.summary) ||
      safeText(profile?.headline);

    if (!job) {
      return (
        originalSummary ||
        "Add your professional summary in your UDAAN profile."
      );
    }

    const targetRole = safeText(job?.title);

    const relevantSkills =
      skillAnalysis.relevantProfileSkills.length > 0
        ? skillAnalysis.relevantProfileSkills
        : skillAnalysis.matchedRequiredSkills;

    const experienceYears = profile?.experience_years;

    const parts = [];

    if (originalSummary) {
      parts.push(originalSummary);
    }

    if (targetRole) {
      parts.push(`Interested in opportunities as a ${targetRole}.`);
    }

    if (relevantSkills.length > 0) {
      parts.push(
        `Relevant skills include ${relevantSkills.join(", ")}.`
      );
    }

    if (
      experienceYears !== null &&
      experienceYears !== undefined &&
      experienceYears !== ""
    ) {
      parts.push(
        `Profile-listed experience: ${experienceYears} year(s).`
      );
    }

    return (
      parts.join(" ") ||
      "Add your professional summary and skills to your UDAAN profile."
    );
  }, [profile, job, skillAnalysis]);

  // Skills most relevant to the selected job appear first.
  const resumeSkills = useMemo(() => {
    if (!job) return userSkills;

    const prioritized = [
      ...skillAnalysis.relevantProfileSkills,
      ...skillAnalysis.matchedRequiredSkills,
      ...skillAnalysis.otherProfileSkills,
    ];

    return [...new Set(prioritized)];
  }, [job, userSkills, skillAnalysis]);

  function handlePrint() {
    window.print();
  }

  function handleLogout() {
    logout();
    window.location.href = "/login";
  }

  return (
    <div className="jobseeker-dashboard">
      <aside className="jobseeker-sidebar">
        <Link to="/job-seeker/dashboard" className="jobseeker-brand">
          <span className="brand-mark">U</span>
          <div className="brand-text">
            <strong>UDAAN</strong>
            <small>CAREERS</small>
          </div>
        </Link>

        <div className="sidebar-label">PORTAL NAVIGATION</div>

        <nav className="jobseeker-navigation">
          {NAVIGATION_ITEMS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-link ${
                item.path === "/resume-generator" ? "active" : ""
              }`}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-link logout-link"
            onClick={handleLogout}
          >
            <Icon name="logout" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div>
            <div className="topbar-label">JOB SEEKER PORTAL</div>
            <div className="topbar-title">
              <h2>Resume Generator</h2>
            </div>
          </div>

          <div className="dashboard-user">
            <div className="user-avatar">
              {fullName
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join("") || "U"}
            </div>

            <div className="user-details">
              <strong>{fullName}</strong>
              <span>
                {profileHeadline || "Add your professional headline"}
              </span>
            </div>
          </div>
        </header>

        <div className="jobseeker-content resume-generator-content">
          <div className="resume-page-heading no-print">
            <div>
              <span className="resume-eyebrow">CAREER DEVELOPMENT</span>
              <h1>
                {job ? "Job-Tailored ATS Resume" : "ATS Resume Builder"}
              </h1>
              <p>
                {job
                  ? "Your resume is organized around the selected job and your actual profile information."
                  : "Create a professional resume using the information saved in your UDAAN profile."}
              </p>
            </div>

            <button
              type="button"
              className="resume-print-button"
              onClick={handlePrint}
              disabled={loading || !!error}
            >
              Print / Save as PDF
            </button>
          </div>

          {loading && (
            <div className="resume-state-card no-print">
              <div className="resume-spinner" />
              <p>Preparing your resume...</p>
            </div>
          )}

          {!loading && error && (
            <div className="resume-error-card no-print">
              <h3>Unable to generate resume</h3>
              <p>{error}</p>
              <Link to="/login">Go to Login</Link>
            </div>
          )}

          {!loading && !error && profile && (
            <>
              {job && (
                <section className="resume-job-card no-print">
                  <span className="resume-eyebrow">TARGET JOB</span>
                  <h2>{job.title || "Selected Opportunity"}</h2>
                  <p>{companyName || "Company not specified"}</p>

                  <div className="resume-job-skills">
                    {requiredSkills.length ? (
                      requiredSkills.map((skill) => (
                        <span key={skill}>{skill}</span>
                      ))
                    ) : (
                      <span>No required skills specified</span>
                    )}
                  </div>

                  <p>
                    The resume below prioritizes your profile information
                    relevant to this job. Missing skills are not added to
                    your qualifications.
                  </p>
                </section>
              )}

              {job && (
                <section className="resume-analysis-card no-print">
                  <div className="resume-analysis-heading">
                    <div>
                      <span className="resume-eyebrow">SKILL ANALYSIS</span>
                      <h2>Your Job Skill Match</h2>
                    </div>
                    <strong>{skillAnalysis.percentage}%</strong>
                  </div>

                  <div className="resume-analysis-track">
                    <div
                      className="resume-analysis-fill"
                      style={{
                        width: `${skillAnalysis.percentage}%`,
                      }}
                    />
                  </div>

                  <div className="resume-analysis-columns">
                    <div>
                      <h3>
                        Matched Required Skills (
                        {skillAnalysis.matchedRequiredSkills.length})
                      </h3>
                      <p>
                        {skillAnalysis.matchedRequiredSkills.length
                          ? skillAnalysis.matchedRequiredSkills.join(", ")
                          : "No matching required skills found in your profile."}
                      </p>
                    </div>

                    <div>
                      <h3>
                        Skills to Develop (
                        {skillAnalysis.missingRequiredSkills.length})
                      </h3>
                      <p>
                        {skillAnalysis.missingRequiredSkills.length
                          ? skillAnalysis.missingRequiredSkills.join(", ")
                          : "You have all the listed required skills in your profile."}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* GENERATED RESUME */}
              <article className="ats-resume">
                <header className="ats-resume-header">
                  <h1>{fullName}</h1>

                  <p className="ats-contact-line">
                    {[email, phone, city].filter(Boolean).join(" | ")}
                  </p>

                  <div className="ats-links">
                    {profile.linkedin_url && (
                      <span>LinkedIn: {profile.linkedin_url}</span>
                    )}

                    {profile.github_url && (
                      <span>GitHub: {profile.github_url}</span>
                    )}

                    {profile.portfolio_url && (
                      <span>Portfolio: {profile.portfolio_url}</span>
                    )}
                  </div>

                  {job && (
                    <p className="ats-target-role">
                      Target Role: {job.title}
                      {companyName ? ` | ${companyName}` : ""}
                    </p>
                  )}
                </header>

                <section className="ats-section">
                  <h2>PROFESSIONAL SUMMARY</h2>
                  <p>{tailoredSummary}</p>
                </section>

                <section className="ats-section">
                  <h2>TECHNICAL SKILLS</h2>

                  <p>
                    {resumeSkills.length
                      ? resumeSkills.join(", ")
                      : "Add your technical skills in your profile."}
                  </p>
                </section>

                <section className="ats-section">
                  <h2>WORK EXPERIENCE</h2>

                  {experiences.length ? (
                    experiences.map((experience, index) => (
                      <div className="ats-entry" key={index}>
                        <h3>{getExperienceTitle(experience)}</h3>

                        <p className="ats-entry-meta">
                          {[
                            experience.company,
                            experience.location,
                          ]
                            .filter(Boolean)
                            .join(" | ")}

                          {(experience.start_date ||
                            experience.end_date) &&
                            ` | ${
                              formatDate(experience.start_date)
                            } - ${
                              experience.end_date
                                ? formatDate(experience.end_date)
                                : "Present"
                            }`}
                        </p>

                        {experience.description && (
                          <p className="ats-entry-description">
                            {experience.description}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p>
                      Add your work experience to your UDAAN profile.
                    </p>
                  )}

                  {profile.experience_years !== null &&
                    profile.experience_years !== undefined &&
                    profile.experience_years !== "" && (
                      <p>
                        Total experience: {profile.experience_years} year(s)
                      </p>
                    )}
                </section>

                <section className="ats-section">
                  <h2>PROJECTS</h2>

                  {projects.length ? (
                    projects.map((project, index) => (
                      <div className="ats-entry" key={index}>
                        <h3>{project.name || "Project"}</h3>

                        {project.technologies && (
                          <p className="ats-entry-meta">
                            Technologies: {getProjectTechnologies(project)}
                          </p>
                        )}

                        {project.description && (
                          <p className="ats-entry-description">
                            {project.description}
                          </p>
                        )}

                        {project.project_url && (
                          <p className="ats-entry-meta">
                            Project URL: {project.project_url}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p>Add your projects to your UDAAN profile.</p>
                  )}
                </section>

                <section className="ats-section">
                  <h2>EDUCATION</h2>
                  <p className="ats-preserve-lines">
                    {profile.education ||
                      "Add your education details in your UDAAN profile."}
                  </p>
                </section>

                <section className="ats-section">
                  <h2>CERTIFICATIONS</h2>

                  {certifications.length ? (
                    certifications.map((certification, index) => (
                      <div className="ats-entry" key={index}>
                        <h3>{certification.name || "Certification"}</h3>

                        <p className="ats-entry-meta">
                          {[
                            certification.issuer,
                            certification.issue_year,
                          ]
                            .filter(Boolean)
                            .join(" | ")}
                        </p>

                        {certification.credential_url && (
                          <p className="ats-entry-meta">
                            Credential: {certification.credential_url}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p>
                      Add your certifications to your UDAAN profile.
                    </p>
                  )}
                </section>

                {job && (
                  <section className="ats-section">
                    <h2>JOB REQUIREMENT ALIGNMENT</h2>

                    <p>
                      <strong>Matching skills: </strong>
                      {skillAnalysis.matchedRequiredSkills.length
                        ? skillAnalysis.matchedRequiredSkills.join(", ")
                        : "No direct matches found in your profile."}
                    </p>

                    <p>
                      <strong>Skills to develop: </strong>
                      {skillAnalysis.missingRequiredSkills.length
                        ? skillAnalysis.missingRequiredSkills.join(", ")
                        : "No missing required skills."}
                    </p>
                  </section>
                )}
              </article>

              {job && skillAnalysis.missingRequiredSkills.length > 0 && (
                <section className="resume-learning-card no-print">
                  <span className="resume-eyebrow">SKILL DEVELOPMENT</span>
                  <h2>Recommended Learning</h2>
                  <p>
                    These skills are listed in the job requirements but
                    were not found in your profile.
                  </p>

                  {skillAnalysis.missingRequiredSkills.map((skill) => (
                    <div className="resume-learning-row" key={skill}>
                      <strong>{skill}</strong>
                      <a
                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                          `${skill} beginner tutorial`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Find tutorials on YouTube
                      </a>
                    </div>
                  ))}
                </section>
              )}

              <div className="resume-footer-actions no-print">
                <Link to="/profile" className="resume-edit-button">
                  Edit Profile
                </Link>

                <button
                  type="button"
                  className="resume-print-button"
                  onClick={handlePrint}
                >
                  Print / Save as PDF
                </button>
              </div>

              <p className="resume-disclaimer no-print">
                This resume is tailored using your selected job and the
                information in your UDAAN profile. Review all details before
                applying. Missing skills are not presented as your
                qualifications.
              </p>
            </>
          )}
        </div>

        <footer className="jobseeker-footer no-print">
          <span>© {new Date().getFullYear()} UDAAN Careers</span>
          <span>Building opportunities for everyone.</span>
        </footer>
      </main>
    </div>
  );
}
