
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

import "./JobSeekerDashboard.css";
import "./OpportunityCard.css";

const NAVIGATION_ITEMS = [
  { label: "Overview", path: "/job-seeker/dashboard", icon: "grid" },
  { label: "Find Jobs", path: "/jobs", icon: "search" },
  { label: "My Profile", path: "/profile", icon: "user" },
  { label: "Saved Jobs", path: "/saved-jobs", icon: "bookmark" },
  { label: "My Applications", path: "/my-applications", icon: "briefcase" },
  { label: "Resume Generator", path: "/resume-generator", icon: "file-text" },
];

const ICONS = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
  bookmark: <path d="M6 4h12v17l-6-4-6 4z" />,
  briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V4h8v3M3 12h18" /></>,
  "file-text": <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
  compass: <><circle cx="12" cy="12" r="10" /><path d="m16.2 7.8-2.7 6.4-6.4 2.7 2.7-6.4z" /></>,
  logout: <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />,
  arrow: <path d="M5 12h14m-7-7 7 7-7 7" />,
  close: <path d="m18 6-12 12M6 6l12 12" />,
  pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
  building: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2" /></>,
  globe: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" /></>,
};

function Icon({ name, className = "" }) {
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name] || null}
    </svg>
  );
}

function calculateProfileCompletion(profile) {
  if (!profile) return 0;

  const fields = [
    profile.phone,
    profile.city,
    profile.state,
    profile.headline,
    profile.summary,
    Array.isArray(profile.skills) && profile.skills.length > 0,
    profile.experience_years !== null &&
    profile.experience_years !== undefined,
    profile.education,
  ];

  const completed = fields.filter((field) => {
    if (typeof field === "boolean") return field;
    return field !== null && field !== undefined && String(field).trim() !== "";
  }).length;

  return Math.round((completed / fields.length) * 100);
}

function formatJobType(value) {
  if (!value) return "Full Time";

  return String(value)
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(value) {
  if (!value) return "Recently posted";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently posted";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getCompanyName(job) {
  return (
    job?.company_name ||
    job?.company?.name ||
    (typeof job?.company === "string" ? job.company : "") ||
    "Company not specified"
  );
}

function getJobLocation(job) {
  return [job?.location, job?.city, job?.state]
    .filter(Boolean)
    .join(", ") || "India";
}

function getSector(job) {
  const sector = String(job?.sector || job?.category || "").toLowerCase();

  if (sector.includes("government") || sector.includes("public")) {
    return "Government";
  }

  if (sector.includes("intern")) return "Internship";

  return "Private Sector";
}

function getDescription(job) {
  return (
    job?.description ||
    job?.job_description ||
    job?.overview ||
    "The employer has not provided a detailed job description."
  );
}

export default function JobSeekerDashboard() {
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savedCount, setSavedCount] = useState(0);
  const [applicationCount, setApplicationCount] = useState(0);
  const [savedJobIds, setSavedJobIds] = useState([]);
  const [savingJobIds, setSavingJobIds] = useState([]);
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [
          profileResponse,
          jobsResponse,
          savedResponse,
          applicationResponse,
        ] = await Promise.all([
          apiRequest("/profiles/me", { token }),
          apiRequest("/jobs?limit=10"),
          apiRequest("/career/saved", { token }),
          apiRequest("/career/applications", { token }),
        ]);

        if (!active) return;

        const profileData = profileResponse?.data;
        setProfile(profileData?.profile || profileData || null);

        const jobsData =
          jobsResponse?.data?.jobs ||
          jobsResponse?.data?.data?.jobs ||
          jobsResponse?.data ||
          [];

        setJobs(Array.isArray(jobsData) ? jobsData : []);

        const savedJobs =
          savedResponse?.data?.jobs ||
          savedResponse?.data?.savedJobs ||
          [];

        const applications =
          applicationResponse?.data?.applications ||
          applicationResponse?.data?.jobs ||
          [];

        const ids = savedJobs
          .map((item) => Number(item.job_id ?? item.job?.id ?? item.id))
          .filter((id) => Number.isFinite(id));

        setSavedJobIds(ids);
        setSavedCount(savedResponse?.data?.count ?? savedJobs.length);
        setApplicationCount(
          applicationResponse?.data?.count ?? applications.length
        );
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load dashboard information.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (token) {
      loadDashboard();
    } else {
      setLoading(false);
      setError("Please log in to view your dashboard.");
    }

    return () => {
      active = false;
    };
  }, [token]);

  async function handleSaveJob(jobId) {
    if (!token) {
      navigate("/login");
      return;
    }

    const numericJobId = Number(jobId);
    const isSaved = savedJobIds.includes(numericJobId);

    if (savingJobIds.includes(numericJobId)) return;

    setSavingJobIds((previous) => [...previous, numericJobId]);

    try {
      await apiRequest(`/career/saved/${jobId}`, {
        token,
        method: isSaved ? "DELETE" : "POST",
      });

      setSavedJobIds((previous) =>
        isSaved
          ? previous.filter((id) => id !== numericJobId)
          : [...previous, numericJobId]
      );

      setSavedCount((previous) =>
        Math.max(0, previous + (isSaved ? -1 : 1))
      );
    } catch (err) {
      setError(err.message || "Unable to update saved job.");
    } finally {
      setSavingJobIds((previous) =>
        previous.filter((id) => id !== numericJobId)
      );
    }
  }

  const completion = calculateProfileCompletion(profile);

  const displayName =
    profile?.full_name ||
    user?.full_name ||
    user?.name ||
    user?.email ||
    "Job Seeker";

  const filteredJobs = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return jobs.filter((job) => {
      const searchableText = [
        job.title,
        getCompanyName(job),
        job.location,
        job.city,
        job.state,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !search || searchableText.includes(search);

      const matchesType =
        selectedType === "all" ||
        String(job.job_type || "").toLowerCase() === selectedType;

      return matchesSearch && matchesType;
    });
  }, [jobs, searchTerm, selectedType]);

  function openOpportunity(job) {
    setSelectedOpportunity(job);
  }

  function closeOpportunity() {
    setSelectedOpportunity(null);
  }

  function handleLogout() {
    if (logout) logout();
    navigate("/login");
  }

  function handlePrintOpportunity() {
    window.print();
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
          {NAVIGATION_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-link ${isActive ? "active" : ""}`}
              >
                <Icon name={item.icon} className="sidebar-icon" />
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
            <Icon name="logout" className="sidebar-icon" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div className="topbar-title">
            <span className="topbar-label">CAREER HUB</span>
            <h2>Dashboard Overview</h2>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="dashboard-user"
              onClick={() => navigate("/profile")}
            >
              <div className="user-avatar">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="user-details">
                <strong>{displayName}</strong>
                <span>{profile?.headline || "Job Seeker"}</span>
              </div>
            </button>
          </div>
        </header>

        <div className="jobseeker-content">
          {error && (
            <div className="dashboard-error" role="alert">
              <span className="error-icon">!</span>
              <p>{error}</p>
              <button type="button" onClick={() => setError("")}>
                Dismiss
              </button>
            </div>
          )}

          <section className="dashboard-welcome">
            <div className="welcome-text">
              <span className="welcome-label">WELCOME BACK</span>
              <h1>
                Ready for your next opportunity,{" "}
                {displayName.split(" ")[0]}?
              </h1>
              <p>
                Discover relevant openings, keep track of your applications
                and build a stronger professional profile.
              </p>
            </div>

            <Link to="/jobs" className="find-jobs-button">
              <span>Explore Jobs</span>
              <Icon name="arrow" className="button-icon" />
            </Link>
          </section>

          <section className="metrics-grid">
            <div className="metric-card profile-card">
              <div className="metric-header">
                <div>
                  <span className="metric-title">Profile Strength</span>
                  <h3>{loading ? "--" : `${completion}%`}</h3>
                </div>
                <div className="metric-badge-icon">
                  <Icon name="user" />
                </div>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${loading ? 0 : completion}%` }}
                />
              </div>

              <p className="metric-subtext">
                {completion === 100
                  ? "Your profile information is complete."
                  : "Complete your profile to give employers a clearer picture of your skills."}
              </p>

              <Link to="/profile" className="metric-action">
                Edit Profile →
              </Link>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <div>
                  <span className="metric-title">My Applications</span>
                  <h3>{loading ? "--" : applicationCount}</h3>
                </div>
                <div className="metric-badge-icon blue">
                  <Icon name="briefcase" />
                </div>
              </div>

              <p className="metric-subtext">
                Review the status of jobs you have applied to.
              </p>

              <Link to="/my-applications" className="metric-action">
                View Applications →
              </Link>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <div>
                  <span className="metric-title">Saved Jobs</span>
                  <h3>{loading ? "--" : savedCount}</h3>
                </div>
                <div className="metric-badge-icon purple">
                  <Icon name="bookmark" />
                </div>
              </div>

              <p className="metric-subtext">
                Return to the opportunities you have bookmarked.
              </p>

              <Link to="/saved-jobs" className="metric-action">
                View Saved Jobs →
              </Link>
            </div>
          </section>

          <section className="dashboard-section">
            <div className="section-title-row">
              <div>
                <h2>Quick Actions</h2>
                <p>Access your most-used career tools.</p>
              </div>
            </div>

            <div className="quick-access-grid">
              <Link to="/saved-jobs" className="quick-access-card">
                <div className="quick-card-icon saved-icon">
                  <Icon name="bookmark" />
                </div>
                <h3>Saved Jobs</h3>
                <p>Revisit your bookmarked positions</p>
                <span className="quick-card-arrow">→</span>
              </Link>

              <Link to="/my-applications" className="quick-access-card">
                <div className="quick-card-icon applications-icon">
                  <Icon name="briefcase" />
                </div>
                <h3>Applications</h3>
                <p>Track your application progress</p>
                <span className="quick-card-arrow">→</span>
              </Link>

              <Link to="/resume-generator" className="quick-access-card">
                <div className="quick-card-icon resume-icon">
                  <Icon name="file-text" />
                </div>
                <h3>Resume Builder</h3>
                <p>Create a professional resume</p>
                <span className="quick-card-arrow">→</span>
              </Link>
            </div>
          </section>


          <section className="dashboard-section opportunities-section">
            <div className="opportunities-heading">
              <div className="opportunities-heading-copy">
                <span className="opportunities-eyebrow">CAREER DISCOVERY</span>
                <h2>Latest Opportunities</h2>
                <p>Discover roles that match your interests and take your next career step.</p>
              </div>

              <div className="opportunities-count">
                <strong>{filteredJobs.length}</strong>
                <span>Opportunities</span>
              </div>
            </div>

            <div className="opportunities-toolbar">
              <div className="opportunities-search">
                <Icon name="search" className="search-icon" />
                <input
                  type="text"
                  placeholder="Search job title, company or location..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="dashboard-search-input"
                />
              </div>

              <select
                className="dashboard-select"
                value={selectedType}
                onChange={(event) => setSelectedType(event.target.value)}
              >
                <option value="all">All Job Types</option>
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </div>

            {loading ? (
              <div className="dashboard-loading-skeleton">
                <div className="spinner" />
                <span>Finding the latest opportunities...</span>
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="dashboard-empty">
                <Icon name="search" className="empty-icon" />
                <h3>No matching opportunities found</h3>
                <p>Try another search term or change your selected job type.</p>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedType("all");
                  }}
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="professional-jobs-list">
                {filteredJobs.map((job) => {
                  const numericId = Number(job.id);
                  const isSaved = savedJobIds.includes(numericId);
                  const isSaving = savingJobIds.includes(numericId);
                  const company = getCompanyName(job);
                  const skills = Array.isArray(job.required_skills)
                    ? job.required_skills
                    : [];

                  return (
                    <article className="professional-job-card" key={job.id}>
                      <div className="professional-job-main">
                        <div className="professional-company-avatar">
                          {company.charAt(0).toUpperCase()}
                        </div>

                        <div className="professional-job-content">
                          <div className="professional-job-heading">
                            <div className="professional-job-title-group">
                              <h3>{job.title || "Untitled Position"}</h3>
                              <p>{company}</p>
                            </div>

                            <span className="professional-job-type">
                              {formatJobType(job.job_type)}
                            </span>
                          </div>

                          <div className="professional-job-meta">
                            <span>
                              <Icon name="pin" />
                              {getJobLocation(job)}
                            </span>

                            <span>
                              <Icon name="calendar" />
                              {formatDate(job.created_at)}
                            </span>

                            {job.is_remote && (
                              <span className="professional-remote">
                                <Icon name="globe" />
                                Remote
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="professional-job-bottom">
                        <div className="professional-skills-area">
                          <span className="professional-skills-label">
                            REQUIRED SKILLS
                          </span>

                          <div className="professional-skill-tags">
                            {skills.length > 0 ? (
                              <>
                                {skills.slice(0, 4).map((skill, index) => (
                                  <span
                                    className="professional-skill-tag"
                                    key={`${skill}-${index}`}
                                  >
                                    {skill}
                                  </span>
                                ))}

                                {skills.length > 4 && (
                                  <span className="professional-more-skills">
                                    +{skills.length - 4} more
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="professional-no-skills">
                                Skills not specified
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="professional-job-actions">
                          <button
                            type="button"
                            className={`professional-save-button ${isSaved ? "is-saved" : ""
                              }`}
                            onClick={() => handleSaveJob(job.id)}
                            disabled={isSaving}
                          >
                            {isSaving
                              ? "Saving..."
                              : isSaved
                                ? "✓ Saved"
                                : "☆ Save"}
                          </button>

                          <Link
                            to={`/jobs/${job.id}`}
                            className="professional-view-button"
                          >
                            View Position
                            <Icon name="arrow" />
                          </Link>

                          <button
                            type="button"
                            className="professional-generate-button"
                            onClick={() => navigate(`/opportunity/${job.id}`)}
                          >
                            <Icon name="file-text" />
                            Generate Opportunity Card
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="opportunities-footer">
              <span>Showing {filteredJobs.length} of {jobs.length} opportunities</span>
              <Link to="/jobs">Explore all jobs <span>→</span></Link>
            </div>
          </section>


          <footer className="jobseeker-footer">
            <p>© {new Date().getFullYear()} UDAAN Careers. All rights reserved.</p>
            <span>Empowering India's Career Aspirations</span>
          </footer>
        </div>
      </main>

      {selectedOpportunity && (
        <div
          className="opportunity-modal-overlay no-print"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeOpportunity();
          }}
        >
          <section
            className="opportunity-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="opportunity-title"
          >
            <div className="opportunity-modal-toolbar">
              <div>
                <span className="opportunity-toolbar-eyebrow">UDAAN CAREERS</span>
                <h2>Opportunity Preview</h2>
              </div>

              <button
                type="button"
                className="opportunity-close-button"
                onClick={closeOpportunity}
                aria-label="Close opportunity preview"
              >
                <Icon name="close" />
              </button>
            </div>

            <article className="generated-opportunity-card">
              <header className="opportunity-card-header">
                <div className="opportunity-brand">
                  <span className="opportunity-brand-mark">U</span>
                  <div>
                    <strong>UDAAN</strong>
                    <small>CAREERS</small>
                  </div>
                </div>

                <span className="opportunity-card-label">
                  OPPORTUNITY SPOTLIGHT
                </span>
              </header>

              <div className="opportunity-card-body">
                <div className="opportunity-sector-row">
                  <span className="opportunity-sector">
                    {getSector(selectedOpportunity)}
                  </span>
                  <span className="opportunity-employment">
                    {formatJobType(selectedOpportunity.job_type)}
                  </span>
                </div>

                <h1 id="opportunity-title">
                  {selectedOpportunity.title || "Untitled Position"}
                </h1>

                <h2 className="opportunity-company">
                  {getCompanyName(selectedOpportunity)}
                </h2>

                <div className="opportunity-detail-grid">
                  <div className="opportunity-detail">
                    <Icon name="pin" />
                    <div>
                      <small>LOCATION</small>
                      <strong>{getJobLocation(selectedOpportunity)}</strong>
                    </div>
                  </div>

                  <div className="opportunity-detail">
                    <Icon name="building" />
                    <div>
                      <small>WORKPLACE</small>
                      <strong>
                        {selectedOpportunity.is_remote
                          ? "Remote"
                          : "On-site / Not specified"}
                      </strong>
                    </div>
                  </div>

                  <div className="opportunity-detail">
                    <Icon name="calendar" />
                    <div>
                      <small>DATE POSTED</small>
                      <strong>{formatDate(selectedOpportunity.created_at)}</strong>
                    </div>
                  </div>

                  <div className="opportunity-detail">
                    <Icon name="briefcase" />
                    <div>
                      <small>EMPLOYMENT TYPE</small>
                      <strong>{formatJobType(selectedOpportunity.job_type)}</strong>
                    </div>
                  </div>
                </div>

                <section className="opportunity-description-section">
                  <h3>About this opportunity</h3>
                  <p>{getDescription(selectedOpportunity)}</p>
                </section>

                <section className="opportunity-skills-section">
                  <h3>Required skills</h3>

                  {Array.isArray(selectedOpportunity.required_skills) &&
                    selectedOpportunity.required_skills.length > 0 ? (
                    <div className="opportunity-skills-list">
                      {selectedOpportunity.required_skills.map((skill, index) => (
                        <span key={`${skill}-${index}`}>{skill}</span>
                      ))}
                    </div>
                  ) : (
                    <p className="opportunity-no-skills">
                      Specific skills have not been listed by the employer.
                    </p>
                  )}
                </section>

                <div className="opportunity-card-note">
                  Review the employer's eligibility requirements and application
                  instructions before applying.
                </div>
              </div>

              <footer className="opportunity-card-footer">
                <span>UDAAN CAREERS · YOUR NEXT STEP STARTS HERE</span>
                <strong>OPPORTUNITY PROFILE</strong>
              </footer>
            </article>

            <div className="opportunity-modal-actions">
              <button
                type="button"
                className="opportunity-secondary-action"
                onClick={handlePrintOpportunity}
              >
                Download as PDF
              </button>

              <button
                type="button"
                className="opportunity-primary-action"
                onClick={() =>
                  navigate(
                    `/resume-generator?jobId=${selectedOpportunity.id}`
                  )
                }
              >
                Generate Tailored Resume
                <Icon name="arrow" />
              </button>
            </div>
          </section>
        </div>
      )}

      {selectedOpportunity && (
        <div className="opportunity-print-only">
          <article className="generated-opportunity-card">
            <header className="opportunity-card-header">
              <div className="opportunity-brand">
                <span className="opportunity-brand-mark">U</span>
                <div>
                  <strong>UDAAN</strong>
                  <small>CAREERS</small>
                </div>
              </div>
              <span className="opportunity-card-label">OPPORTUNITY SPOTLIGHT</span>
            </header>

            <div className="opportunity-card-body">
              <div className="opportunity-sector-row">
                <span className="opportunity-sector">
                  {getSector(selectedOpportunity)}
                </span>
                <span className="opportunity-employment">
                  {formatJobType(selectedOpportunity.job_type)}
                </span>
              </div>

              <h1>{selectedOpportunity.title || "Untitled Position"}</h1>
              <h2 className="opportunity-company">
                {getCompanyName(selectedOpportunity)}
              </h2>

              <div className="opportunity-detail-grid">
                <div className="opportunity-detail">
                  <Icon name="pin" />
                  <div><small>LOCATION</small><strong>{getJobLocation(selectedOpportunity)}</strong></div>
                </div>
                <div className="opportunity-detail">
                  <Icon name="building" />
                  <div><small>WORKPLACE</small><strong>{selectedOpportunity.is_remote ? "Remote" : "On-site / Not specified"}</strong></div>
                </div>
                <div className="opportunity-detail">
                  <Icon name="calendar" />
                  <div><small>DATE POSTED</small><strong>{formatDate(selectedOpportunity.created_at)}</strong></div>
                </div>
                <div className="opportunity-detail">
                  <Icon name="briefcase" />
                  <div><small>EMPLOYMENT TYPE</small><strong>{formatJobType(selectedOpportunity.job_type)}</strong></div>
                </div>
              </div>

              <section className="opportunity-description-section">
                <h3>About this opportunity</h3>
                <p>{getDescription(selectedOpportunity)}</p>
              </section>

              <section className="opportunity-skills-section">
                <h3>Required skills</h3>
                {Array.isArray(selectedOpportunity.required_skills) &&
                  selectedOpportunity.required_skills.length ? (
                  <div className="opportunity-skills-list">
                    {selectedOpportunity.required_skills.map((skill, index) => (
                      <span key={`${skill}-${index}`}>{skill}</span>
                    ))}
                  </div>
                ) : (
                  <p>Specific skills have not been listed by the employer.</p>
                )}
              </section>

              <div className="opportunity-card-note">
                Review the employer's eligibility requirements and application
                instructions before applying.
              </div>
            </div>

            <footer className="opportunity-card-footer">
              <span>UDAAN CAREERS · YOUR NEXT STEP STARTS HERE</span>
              <strong>OPPORTUNITY PROFILE</strong>
            </footer>
          </article>
        </div>
      )}
    </div>
  );
}
