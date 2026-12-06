
import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

import "./JobSeekerDashboard.css";
import "./JobDetails.css";

// ============================================================
// JOB SEEKER NAVIGATION
// ============================================================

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
      <path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" />
    </>
  ),
  "file-text": (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h8" />
    </>
  ),
  logout: (
    <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  ),
  arrow: (
    <>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </>
  ),
};

function Icon({ name, className = "" }) {
  return (
    <svg
      className={className || "icon"}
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

// ============================================================
// RESPONSE HELPERS
// ============================================================

function getResponseData(response) {
  return response?.data ?? response;
}

function getJobFromResponse(response) {
  const data = getResponseData(response);
  return data?.job ?? data;
}

function getProfileFromResponse(response) {
  const data = getResponseData(response);
  return data?.profile ?? data;
}

function getSavedJobsFromResponse(response) {
  const data = getResponseData(response);

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.savedJobs)) return data.savedJobs;
  if (Array.isArray(data?.saved_jobs)) return data.saved_jobs;
  if (Array.isArray(data?.jobs)) return data.jobs;

  return [];
}

function getApplicationsFromResponse(response) {
  const data = getResponseData(response);

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.applications)) return data.applications;
  if (Array.isArray(data?.data?.applications)) return data.data.applications;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

// ============================================================
// FORMATTING HELPERS
// ============================================================

function normalizeSkills(skills) {
  if (Array.isArray(skills)) {
    return skills
      .map((skill) =>
        typeof skill === "string" ? skill.trim() : skill?.name?.trim()
      )
      .filter(Boolean);
  }

  if (typeof skills === "string") {
    return skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
  }

  return [];
}

function formatSalary(job) {
  if (job?.salary_min == null && job?.salary_max == null) {
    return "Not disclosed";
  }

  const formatAmount = (amount) =>
    Number(amount).toLocaleString("en-IN");

  if (job.salary_min != null && job.salary_max != null) {
    return `₹${formatAmount(job.salary_min)} - ₹${formatAmount(job.salary_max)}`;
  }

  if (job.salary_min != null) {
    return `From ₹${formatAmount(job.salary_min)}`;
  }

  return `Up to ₹${formatAmount(job.salary_max)}`;
}

function formatJobType(type) {
  if (!type) return "Not specified";

  const labels = {
    full_time: "Full-time",
    part_time: "Part-time",
    internship: "Internship",
    contract: "Contract",
    temporary: "Temporary",
    freelance: "Freelance",
  };

  return (
    labels[String(type).toLowerCase()] ||
    String(type).replaceAll("_", " ").replace(/\b\w/g, (char) =>
      char.toUpperCase()
    )
  );
}

function formatDate(date) {
  if (!date) return "Not specified";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not specified";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getJobLocation(job) {
  if (job?.is_remote) {
    const location = [job?.location, job?.state]
      .filter(Boolean)
      .join(", ");

    return location ? `${location} · Remote available` : "Remote";
  }

  return (
    [job?.location, job?.state].filter(Boolean).join(", ") ||
    "Location not specified"
  );
}

// ============================================================
// SHARED JOB INFORMATION COMPONENT
// ============================================================

function JobInformation({ job, jobSkills }) {
  const companyName =
    job?.company_name ||
    job?.company?.name ||
    job?.company ||
    "Company";

  return (
    <>
      <div className="job-details-header">
        <div className="job-details-company-logo">
          {String(companyName).charAt(0).toUpperCase()}
        </div>

        <div className="job-details-title-area">
          <div className="job-details-status">
            {job.status || "Not specified"}
          </div>

          <h2>{job.title || "Job Opportunity"}</h2>

          <p className="job-details-company-name">
            {companyName}
          </p>
        </div>
      </div>

      <div className="job-details-meta-grid">
        <div className="job-details-meta-item">
          <span>Location</span>
          <strong>{getJobLocation(job)}</strong>
        </div>

        <div className="job-details-meta-item">
          <span>Job Type</span>
          <strong>{formatJobType(job.job_type)}</strong>
        </div>

        <div className="job-details-meta-item">
          <span>Salary</span>
          <strong>{formatSalary(job)}</strong>
        </div>

        <div className="job-details-meta-item">
          <span>Category</span>
          <strong>{job.category || "Not specified"}</strong>
        </div>

        <div className="job-details-meta-item">
          <span>Sector</span>
          <strong>{job.sector || "Not specified"}</strong>
        </div>

        <div className="job-details-meta-item">
          <span>Posted On</span>
          <strong>{formatDate(job.created_at)}</strong>
        </div>

        <div className="job-details-meta-item">
          <span>Application Deadline</span>
          <strong>{formatDate(job.application_deadline)}</strong>
        </div>
      </div>

      <div className="job-details-section">
        <h3>Job Description</h3>

        <p className="job-details-description">
          {job.description || "No job description provided."}
        </p>
      </div>

      {job.eligibility && (
        <div className="job-details-section">
          <h3>Eligibility</h3>
          <p>{job.eligibility}</p>
        </div>
      )}

      <div className="job-details-section">
        <h3>Required Skills</h3>

        {jobSkills.length > 0 ? (
          <div className="job-details-skills">
            {jobSkills.map((skill) => (
              <span key={skill} className="job-details-skill">
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p>No specific skills listed.</p>
        )}
      </div>
    </>
  );
}

// ============================================================
// EMPLOYER VIEW
// ============================================================

function EmployerJobDetailsView({ job, jobSkills, navigate }) {
  return (
    <div className="jobseeker-dashboard">
      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div>
            <div className="topbar-label">
              EMPLOYER PORTAL
            </div>

            <div className="topbar-title">
              <h2>Opportunity Preview</h2>
            </div>
          </div>

          <button
            type="button"
            className="job-details-secondary-button"
            onClick={() => navigate("/employer/dashboard")}
          >
            Back to Dashboard
          </button>
        </header>

        <div className="jobseeker-content job-details-content">
          <div className="job-details-page-heading">
            <div>
              <h1>Job Opportunity Preview</h1>
              <p>
                Review the opportunity information displayed on UDAAN Careers.
              </p>
            </div>
          </div>

          <section className="job-details-card">
            <JobInformation job={job} jobSkills={jobSkills} />

            <div className="job-details-section">
              <h3>Employer View</h3>

              <p>
                You are viewing this opportunity as an employer.
                Job-seeker features such as saving jobs, applying,
                skill matching and resume generation are unavailable here.
              </p>
            </div>

            <div className="job-details-actions">
              <button
                type="button"
                className="job-details-secondary-button"
                onClick={() => window.print()}
              >
                Print Opportunity
              </button>

              <button
                type="button"
                className="job-details-primary-button"
                onClick={() => navigate("/employer/dashboard")}
              >
                Return to Employer Dashboard
              </button>
            </div>
          </section>
        </div>

        <footer className="jobseeker-footer">
          <span>© {new Date().getFullYear()} UDAAN Careers</span>
          <span>Employer Portal</span>
        </footer>
      </main>
    </div>
  );
}

// ============================================================
// ADMIN VIEW
// ============================================================

function AdminJobDetailsView({ job, jobSkills, navigate }) {
  return (
    <div className="jobseeker-dashboard">
      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div>
            <div className="topbar-label">
              ADMINISTRATION PORTAL
            </div>

            <div className="topbar-title">
              <h2>Job Review</h2>
            </div>
          </div>

          <button
            type="button"
            className="job-details-secondary-button"
            onClick={() => navigate("/admin/dashboard")}
          >
            Back to Admin Dashboard
          </button>
        </header>

        <div className="jobseeker-content job-details-content">
          <div className="job-details-page-heading">
            <div>
              <h1>Opportunity Review</h1>
              <p>
                Review the published opportunity and its available information.
              </p>
            </div>
          </div>

          <section className="job-details-card">
            <div className="job-details-section">
              <h3>Administrative Information</h3>

              <div className="job-details-meta-grid">
                <div className="job-details-meta-item">
                  <span>Job ID</span>
                  <strong>{job.id}</strong>
                </div>

                <div className="job-details-meta-item">
                  <span>Current Status</span>
                  <strong>{job.status || "Not specified"}</strong>
                </div>

                <div className="job-details-meta-item">
                  <span>Sector</span>
                  <strong>{job.sector || "Not specified"}</strong>
                </div>

                <div className="job-details-meta-item">
                  <span>Posted On</span>
                  <strong>{formatDate(job.created_at)}</strong>
                </div>
              </div>
            </div>

            <JobInformation job={job} jobSkills={jobSkills} />

            <div className="job-details-section">
              <h3>Administrative Review</h3>

              <p>
                This is the administrative job-details view.
                You can inspect the job information and its current status.
              </p>

              <p>
                Approval, rejection, publishing and deletion must be
                performed through authorized administrative controls.
              </p>
            </div>

            <div className="job-details-actions">
              <button
                type="button"
                className="job-details-secondary-button"
                onClick={() => window.print()}
              >
                Print Opportunity
              </button>

              <button
                type="button"
                className="job-details-primary-button"
                onClick={() => navigate("/admin/dashboard")}
              >
                Return to Admin Dashboard
              </button>
            </div>
          </section>
        </div>

        <footer className="jobseeker-footer">
          <span>© {new Date().getFullYear()} UDAAN Careers</span>
          <span>Administrative Portal</span>
        </footer>
      </main>
    </div>
  );
}

// ============================================================
// JOB SEEKER VIEW
// ============================================================

function JobSeekerJobDetailsView({
  job,
  user,
  token,
  profile,
  profileHeadline,
  isSaved,
  isApplied,
  saving,
  confirming,
  error,
  message,
  jobSkills,
  profileSkills,
  match,
  setIsSaved,
  setIsApplied,
  setSaving,
  setConfirming,
  setError,
  setMessage,
  navigate,
  location,
  logout,
}) {
  const displayName =
    user?.name ||
    user?.full_name ||
    user?.fullName ||
    user?.email ||
    "Job Seeker";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleSaveJob = async () => {
    if (!token) {
      navigate("/login", {
        state: { from: location.pathname },
      });
      return;
    }

    if (!job?.id || saving) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      if (isSaved) {
        await apiRequest(`/career/saved/${job.id}`, {
          method: "DELETE",
          token,
        });

        setIsSaved(false);
        setMessage("Job removed from your saved jobs.");
      } else {
        await apiRequest(`/career/saved/${job.id}`, {
          method: "POST",
          token,
        });

        setIsSaved(true);
        setMessage("Job saved successfully.");
      }
    } catch (err) {
      setError(err?.message || "Unable to update saved job.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmApplication = async () => {
    if (!token) {
      navigate("/login", {
        state: { from: location.pathname },
      });
      return;
    }

    if (!job?.id || confirming || isApplied) return;

    const applicationUrl = job?.application_url || job?.source_url;

    if (!applicationUrl) {
      setError("No external application link is available for this job.");
      return;
    }

    const confirmed = window.confirm(
      "Have you completed your application on the employer's website?"
    );

    if (!confirmed) return;

    setConfirming(true);
    setError("");
    setMessage("");

    try {
      const response = await apiRequest(
        `/career/applications/${job.id}/confirm`,
        {
          method: "POST",
          token,
          body: {
            confirmed: true,
          },
        }
      );

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to record your application."
        );
      }

      setIsApplied(true);

      setMessage(
        "Your application has been recorded successfully. You can view it in My Applications."
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to record your application."
      );
    } finally {
      setConfirming(false);
    }
  };

  const handleGenerateResume = () => {
    if (!token) {
      navigate("/login", {
        state: { from: location.pathname },
      });
      return;
    }

    if (!job?.id) return;

    navigate(`/resume-generator?jobId=${job.id}`);
  };

  const companyName =
    job?.company_name ||
    job?.company?.name ||
    job?.company ||
    "Company";

  const applicationUrl = job?.application_url || job?.source_url;

  return (
    <div className="jobseeker-dashboard">
      {/* JOB SEEKER SIDEBAR */}
      <aside className="jobseeker-sidebar">
        <Link to="/job-seeker/dashboard" className="jobseeker-brand">
          <span className="brand-mark">U</span>

          <div className="brand-text">
            <strong>UDAAN</strong>
            <small>CAREERS</small>
          </div>
        </Link>

        <div className="sidebar-label">
          PORTAL NAVIGATION
        </div>

        <nav className="jobseeker-navigation">
          {NAVIGATION_ITEMS.map((item) => {
            const isActive =
              item.path === "/jobs" ||
              location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-link ${isActive ? "active" : ""}`}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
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

      {/* JOB SEEKER MAIN CONTENT */}
      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div>
            <div className="topbar-label">
              JOB SEEKER PORTAL
            </div>

            <div className="topbar-title">
              <h2>Job Details</h2>
            </div>
          </div>

          <div className="dashboard-user">
            <div className="user-avatar">
              {initials || "U"}
            </div>

            <div className="user-details">
              <strong>{displayName}</strong>
              <span>
                {profileHeadline || "Add your professional headline"}
              </span>
            </div>
          </div>
        </header>

        <div className="jobseeker-content job-details-content">
          <div className="job-details-page-heading">
            <div>
              <h1>Job Opportunity</h1>
              <p>
                Review the job details and check your skill compatibility.
              </p>
            </div>
          </div>

          {error && (
            <div className="job-details-alert job-details-alert-error">
              {error}
            </div>
          )}

          {message && (
            <div className="job-details-alert job-details-alert-success">
              {message}
            </div>
          )}

          {/* JOB INFORMATION */}
          <section className="job-details-card">
            <JobInformation job={job} jobSkills={jobSkills} />

            {/* SKILL MATCH */}
            <div className="job-details-section">
              <div className="job-details-match-heading">
                <div>
                  <h3>Your Skill Match</h3>
                  <p>
                    Comparison based on the skills in your profile.
                  </p>
                </div>

                <div className="job-details-match-percentage">
                  {token ? `${match.percent}%` : "Login required"}
                </div>
              </div>

              {!token ? (
                <p>
                  Sign in and complete your profile to see how your skills
                  match this job.
                </p>
              ) : !profile ? (
                <p>
                  Complete your profile skills to calculate your match.
                  <Link to="/profile"> Update Profile</Link>
                </p>
              ) : jobSkills.length === 0 ? (
                <p>
                  The employer has not listed required skills for this job.
                </p>
              ) : (
                <>
                  <div className="job-details-progress-track">
                    <div
                      className="job-details-progress-fill"
                      style={{ width: `${match.percent}%` }}
                    />
                  </div>

                  <div className="job-details-match-columns">
                    <div>
                      <h4 className="matched-heading">
                        Matched Skills ({match.matched.length})
                      </h4>

                      {match.matched.length > 0 ? (
                        <ul>
                          {match.matched.map((skill) => (
                            <li key={skill}>{skill}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>No matching skills found.</p>
                      )}
                    </div>

                    <div>
                      <h4 className="missing-heading">
                        Skills to Improve ({match.missing.length})
                      </h4>

                      {match.missing.length > 0 ? (
                        <ul>
                          {match.missing.map((skill) => (
                            <li key={skill}>{skill}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>You have all the listed skills.</p>
                      )}
                    </div>
                  </div>

                  {match.missing.length > 0 && (
                    <div className="job-details-learning">
                      <h4>Learn Missing Skills</h4>

                      <p>
                        Use these YouTube searches to find tutorials for
                        the skills you need to improve.
                      </p>

                      <div className="job-details-learning-links">
                        {match.missing.map((skill) => (
                          <a
                            key={skill}
                            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                              skill + " tutorial for beginners"
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Learn {skill} on YouTube ↗
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* JOB SEEKER ACTIONS */}
            <div className="job-details-actions">
              <button
                type="button"
                className={`job-details-save-button ${
                  isSaved ? "saved" : ""
                }`}
                onClick={handleSaveJob}
                disabled={saving}
              >
                {saving
                  ? "Please wait..."
                  : isSaved
                    ? "✓ Saved"
                    : "☆ Save Job"}
              </button>

              <button
                type="button"
                className="job-details-primary-button"
                onClick={handleGenerateResume}
              >
                Generate Tailored Resume
              </button>

              <button
                type="button"
                className="job-details-secondary-button"
                onClick={() => window.print()}
              >
                Print Opportunity
              </button>
            </div>
          </section>

          {/* APPLICATION SECTION */}
          <section className="job-details-application-card">
            <h3>Apply for this Opportunity</h3>

            <p>
              Applications are handled by the employer's website.
              Open the external application page and complete the
              application there.
            </p>

            {applicationUrl ? (
              <a
                href={applicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="job-details-primary-button"
              >
                Apply on Employer Website
                <Icon name="arrow" />
              </a>
            ) : (
              <p className="job-details-no-url">
                The employer has not provided an application link.
              </p>
            )}

            <div className="job-details-confirm-area">
              <p>
                After submitting your application on the employer's
                website, return here and confirm it to record it in UDAAN.
              </p>

              <button
                type="button"
                className={`job-details-confirm-button ${
                  isApplied ? "applied" : ""
                }`}
                onClick={handleConfirmApplication}
                disabled={
                  confirming ||
                  !token ||
                  isApplied ||
                  !applicationUrl
                }
              >
                {isApplied
                  ? "✓ Applied"
                  : confirming
                    ? "Recording..."
                    : "I Have Completed My Application"}
              </button>

              {!token && (
                <p className="job-details-login-note">
                  Sign in to record your application.
                </p>
              )}

              {isApplied && (
                <p className="job-details-login-note">
                  Your application has been recorded in UDAAN.
                </p>
              )}
            </div>

            <p className="job-details-disclaimer">
              UDAAN records your confirmation. It cannot independently
              verify whether the employer received your application.
            </p>
          </section>
        </div>

        <footer className="jobseeker-footer">
          <span>© {new Date().getFullYear()} UDAAN Careers</span>
          <span>Building opportunities for everyone.</span>
        </footer>
      </main>
    </div>
  );
}

// ============================================================
// MAIN JOB DETAILS PAGE
// ============================================================

export default function JobDetails() {
  const { jobId } = useParams();

  const { user, token, logout } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const role = user?.role;

  const isJobSeeker = role === "job_seeker";
  const isEmployer = role === "employer";
  const isAdmin = role === "admin";

  const [job, setJob] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileHeadline, setProfileHeadline] = useState("");

  const [isSaved, setIsSaved] = useState(false);
  const [isApplied, setIsApplied] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const jobSkills = useMemo(
    () => normalizeSkills(job?.required_skills),
    [job]
  );

  const profileSkills = useMemo(
    () => normalizeSkills(profile?.skills),
    [profile]
  );

  const match = useMemo(() => {
    const normalizedProfileSkills = new Set(
      profileSkills.map((skill) => skill.toLowerCase())
    );

    const matched = jobSkills.filter((skill) =>
      normalizedProfileSkills.has(skill.toLowerCase())
    );

    const missing = jobSkills.filter(
      (skill) => !normalizedProfileSkills.has(skill.toLowerCase())
    );

    const percent =
      jobSkills.length > 0
        ? Math.round((matched.length / jobSkills.length) * 100)
        : 0;

    return {
      matched,
      missing,
      percent,
    };
  }, [jobSkills, profileSkills]);

  // ==========================================================
  // LOAD JOB SEEKER PROFILE HEADLINE
  // ==========================================================

  useEffect(() => {
    let cancelled = false;

    async function loadProfileHeadline() {
      if (!token || !isJobSeeker) {
        setProfileHeadline("");
        return;
      }

      try {
        const response = await apiRequest("/profiles/me", { token });

        const responseData = getResponseData(response);
        const profileData = responseData?.profile ?? responseData;

        if (!cancelled) {
          setProfileHeadline(profileData?.headline || "");
        }
      } catch (err) {
        console.error("Failed to load profile headline:", err);
      }
    }

    loadProfileHeadline();

    return () => {
      cancelled = true;
    };
  }, [token, isJobSeeker]);

  // ==========================================================
  // LOAD JOB DETAILS
  // ==========================================================

  useEffect(() => {
    let cancelled = false;

    async function loadJobDetails() {
      setLoading(true);
      setError("");
      setMessage("");

      setJob(null);
      setProfile(null);
      setIsApplied(false);
      setIsSaved(false);

      try {
        const jobResponse = await apiRequest(`/jobs/${jobId}`);
        const jobData = getJobFromResponse(jobResponse);

        if (
          !jobData ||
          jobData?.success === false ||
          !jobData?.id
        ) {
          throw new Error("Unable to find this job.");
        }

        if (cancelled) return;

        setJob(jobData);

        // Only job seekers need profile, saved jobs and applications.
        if (token && isJobSeeker) {
          const [
            profileResult,
            savedResult,
            applicationsResult,
          ] = await Promise.allSettled([
            apiRequest("/profiles/me", { token }),
            apiRequest("/career/saved", { token }),
            apiRequest("/career/applications", { token }),
          ]);

          if (cancelled) return;

          if (profileResult.status === "fulfilled") {
            setProfile(getProfileFromResponse(profileResult.value));
          } else {
            setProfile(null);
          }

          if (savedResult.status === "fulfilled") {
            const savedJobs = getSavedJobsFromResponse(
              savedResult.value
            );

            const alreadySaved = savedJobs.some((item) => {
              const savedJobId =
                item?.job_id ??
                item?.jobId ??
                item?.job?.id ??
                item?.id;

              return String(savedJobId) === String(jobData.id);
            });

            setIsSaved(alreadySaved);
          }

          if (applicationsResult.status === "fulfilled") {
            const applications = getApplicationsFromResponse(
              applicationsResult.value
            );

            const existingApplication = applications.find(
              (application) => {
                const appliedJobId =
                  application?.job_id ??
                  application?.jobId ??
                  application?.job?.id;

                return String(appliedJobId) === String(jobData.id);
              }
            );

            setIsApplied(
              Boolean(
                existingApplication &&
                existingApplication.status !== "WITHDRAWN"
              )
            );
          } else {
            console.error(
              "Failed to load existing applications:",
              applicationsResult.reason
            );

            setIsApplied(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Unable to load job details.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadJobDetails();

    return () => {
      cancelled = true;
    };
  }, [jobId, token, isJobSeeker]);

  // ==========================================================
  // LOADING VIEW
  // ==========================================================

  if (loading) {
    return (
      <div className="job-details-loading">
        <div className="spinner" />
        <p>Loading job details...</p>
      </div>
    );
  }

  // ==========================================================
  // ERROR / JOB NOT FOUND VIEW
  // ==========================================================

  if (!job) {
    const dashboardPath = isAdmin
      ? "/admin/dashboard"
      : isEmployer
        ? "/employer/dashboard"
        : "/job-seeker/dashboard";

    return (
      <div className="job-details-empty">
        <h2>Job not found</h2>

        <p>
          {error ||
            "This opportunity may have been removed or is no longer available."}
        </p>

        <button
          type="button"
          className="job-details-primary-button"
          onClick={() => navigate(dashboardPath)}
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // ==========================================================
  // ADMIN VIEW
  // ==========================================================

  if (isAdmin) {
    return (
      <AdminJobDetailsView
        job={job}
        jobSkills={jobSkills}
        navigate={navigate}
      />
    );
  }

  // ==========================================================
  // EMPLOYER VIEW
  // ==========================================================

  if (isEmployer) {
    return (
      <EmployerJobDetailsView
        job={job}
        jobSkills={jobSkills}
        navigate={navigate}
      />
    );
  }

  // ==========================================================
  // JOB SEEKER VIEW
  // ==========================================================

  if (isJobSeeker) {
    return (
      <JobSeekerJobDetailsView
        job={job}
        user={user}
        token={token}
        profile={profile}
        profileHeadline={profileHeadline}
        isSaved={isSaved}
        isApplied={isApplied}
        saving={saving}
        confirming={confirming}
        error={error}
        message={message}
        jobSkills={jobSkills}
        profileSkills={profileSkills}
        match={match}
        setIsSaved={setIsSaved}
        setIsApplied={setIsApplied}
        setSaving={setSaving}
        setConfirming={setConfirming}
        setError={setError}
        setMessage={setMessage}
        navigate={navigate}
        location={location}
        logout={logout}
      />
    );
  }

  // ==========================================================
  // UNKNOWN ROLE
  // ==========================================================

  return (
    <div className="job-details-empty">
      <h2>Access unavailable</h2>
      <p>Your account does not have permission to view this page.</p>

      <button
        type="button"
        className="job-details-primary-button"
        onClick={() => navigate("/")}
      >
        Go to Homepage
      </button>
    </div>
  );
}
