import React, { useEffect, useState, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import "./JobSeekerDashboard.css";

const NAVIGATION_ITEMS = [
  { label: "Overview", path: "/job-seeker/dashboard", icon: "grid" },
  { label: "Find Jobs", path: "/jobs", icon: "search" },
  { label: "My Profile", path: "/profile", icon: "user" },
  { label: "Saved Jobs", path: "/saved-jobs", icon: "bookmark" },
  { label: "My Applications", path: "/my-applications", icon: "briefcase" },
  { label: "Resume Generator", path: "/resume-generator", icon: "file-text" },
  { label: "Opportunity Pathway", path: "/opportunity-pathway", icon: "compass" },
];

function calculateProfileCompletion(profile) {
  if (!profile) return 0;
  const fields = [
    profile.phone,
    profile.city,
    profile.state,
    profile.headline,
    profile.summary,
    Array.isArray(profile.skills) && profile.skills.length > 0,
    profile.experience_years !== null && profile.experience_years !== undefined,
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
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(value) {
  if (!value) return "Recently posted";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Inline Icon Helper for modern SVG visual hierarchy
function Icon({ name, className = "" }) {
  const icons = {
    grid: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />,
    search: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />,
    user: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />,
    bookmark: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />,
    briefcase: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />,
    "file-text": <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
    compass: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10l-2 1m0 0l-1 2m1-2l2-1m-2 1l-1-2m5 8a9 9 0 11-18 0 9 9 0 0118 0z" />,
    logout: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />,
    chevronRight: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  };

  return (
    <svg className={`icon ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      {icons[name] || null}
    </svg>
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

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [profileResponse, jobsResponse] = await Promise.all([
          apiRequest("/profiles/me", { token }),
          apiRequest("/jobs?limit=10"),
        ]);

        if (!active) return;
        setProfile(profileResponse.data || null);
        setJobs(jobsResponse.data?.jobs || []);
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

  const completion = calculateProfileCompletion(profile);

  const displayName =
    profile?.full_name ||
    user?.full_name ||
    user?.name ||
    "Job Seeker";

  // Filtered jobs memoization
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchesSearch =
        job.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.location?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType =
        selectedType === "all" ||
        (job.job_type && job.job_type.toLowerCase() === selectedType.toLowerCase());

      return matchesSearch && matchesType;
    });
  }, [jobs, searchTerm, selectedType]);

  return (
    <div className="jobseeker-dashboard">
      {/* Sidebar Navigation */}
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
            onClick={logout}
          >
            <Icon name="logout" className="sidebar-icon" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="jobseeker-main">
        {/* Top Navbar Header */}
        <header className="jobseeker-topbar">
          <div className="topbar-title">
            <span className="topbar-label">CAREER HUB</span>
            <h2>Dashboard Overview</h2>
          </div>

          <div className="topbar-actions">
            <div
              className="dashboard-user"
              onClick={() => navigate("/profile")}
              role="button"
              tabIndex={0}
            >
              <div className="user-avatar">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="user-details">
                <strong>{displayName}</strong>
                <span>{profile?.headline || "Job Seeker"}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="jobseeker-content">
          {error && (
            <div className="dashboard-error" role="alert">
              <span className="error-icon">⚠️</span>
              <p>{error}</p>
            </div>
          )}

          {/* Welcome Hero Banner */}
          <section className="dashboard-welcome">
            <div className="welcome-text">
              <span className="welcome-label">WELCOME BACK</span>
              <h1>Ready to step into your next role, {displayName.split(" ")[0]}?</h1>
              <p>
                Explore opportunities matched to your profile, manage active job applications, and update your resume.
              </p>
            </div>
            <Link to="/jobs" className="find-jobs-button">
              <span>Explore Jobs</span>
              <Icon name="chevronRight" className="button-icon" />
            </Link>
          </section>

          {/* Metrics & Profile Progress Row */}
          <section className="metrics-grid">
            {/* Profile Completion Card */}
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
                  ? "Your profile is fully optimized for recruiters!"
                  : "Complete remaining sections to boost recruiter matches."}
              </p>
              <Link to="/profile" className="metric-action">
                Edit Profile →
              </Link>
            </div>

            {/* Application Tracker Widget */}
            <div className="metric-card">
              <div className="metric-header">
                <div>
                  <span className="metric-title">My Applications</span>
                  <h3>--</h3>
                </div>
                <div className="metric-badge-icon blue">
                  <Icon name="briefcase" />
                </div>
              </div>
              <p className="metric-subtext">Track progress across all active job submissions.</p>
              <Link to="/my-applications" className="metric-action">
                View Applications →
              </Link>
            </div>

            {/* Saved Jobs Widget */}
            <div className="metric-card">
              <div className="metric-header">
                <div>
                  <span className="metric-title">Saved Jobs</span>
                  <h3>--</h3>
                </div>
                <div className="metric-badge-icon purple">
                  <Icon name="bookmark" />
                </div>
              </div>
              <p className="metric-subtext">Quickly revisit and submit applications for saved roles.</p>
              <Link to="/saved-jobs" className="metric-action">
                View Saved Roles →
              </Link>
            </div>
          </section>

          {/* Quick Tools Grid */}
          <section className="dashboard-section">
            <div className="section-title-row">
              <div>
                <h2>Quick Actions</h2>
                <p>Essential career acceleration tools at your fingertips.</p>
              </div>
            </div>

            <div className="quick-access-grid">
              <Link to="/saved-jobs" className="quick-access-card">
                <div className="quick-card-icon saved-icon">
                  <Icon name="bookmark" />
                </div>
                <h3>Saved Jobs</h3>
                <p>Access bookmarked positions</p>
                <span className="quick-card-arrow">→</span>
              </Link>

              <Link to="/my-applications" className="quick-access-card">
                <div className="quick-card-icon applications-icon">
                  <Icon name="briefcase" />
                </div>
                <h3>Applications</h3>
                <p>Check interview & status updates</p>
                <span className="quick-card-arrow">→</span>
              </Link>

              <Link to="/resume-generator" className="quick-access-card">
                <div className="quick-card-icon resume-icon">
                  <Icon name="file-text" />
                </div>
                <h3>Resume Builder</h3>
                <p>Craft tailored resumes instantly</p>
                <span className="quick-card-arrow">→</span>
              </Link>

              <Link to="/opportunity-pathway" className="quick-access-card">
                <div className="quick-card-icon pathway-icon">
                  <Icon name="compass" />
                </div>
                <h3>Career Pathways</h3>
                <p>Plan growth and skill trajectories</p>
                <span className="quick-card-arrow">→</span>
              </Link>
            </div>
          </section>

          {/* Latest Jobs Searchable Feed */}
          <section className="dashboard-section">
            <div className="section-title-row flex-wrap">
              <div>
                <h2>Latest Opportunities</h2>
                <p>Handpicked recent job openings across top hiring teams.</p>
              </div>

              {/* Search & Filter Controls */}
              <div className="dashboard-filters">
                <div className="search-input-wrapper">
                  <Icon name="search" className="search-icon" />
                  <input
                    type="text"
                    placeholder="Search by title or company..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="dashboard-search-input"
                  />
                </div>
                <select
                  className="dashboard-select"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  <option value="all">All Job Types</option>
                  <option value="full_time">Full Time</option>
                  <option value="part_time">Part Time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="dashboard-loading-skeleton">
                <div className="spinner"></div>
                <span>Fetching real-time job postings...</span>
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="dashboard-empty">
                <Icon name="search" className="empty-icon" />
                <h3>No jobs match your search criteria</h3>
                <p>Try clearing filters or adjusting your search term.</p>
                <button
                  className="secondary-button"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedType("all");
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="dashboard-jobs-list">
                {filteredJobs.map((job) => (
                  <article className="dashboard-job-card" key={job.id}>
                    <div className="job-card-header">
                      <div className="job-company-avatar">
                        {(job.company_name || "C").charAt(0).toUpperCase()}
                      </div>

                      <div className="dashboard-job-information">
                        <div className="job-title-row">
                          <h3>{job.title}</h3>
                          <span className="job-badge">{formatJobType(job.job_type)}</span>
                        </div>

                        <p className="job-company-name">
                          {job.company_name || "Enterprise Partner"}
                        </p>

                        <div className="job-meta">
                          <span>📍 {job.location || job.state || "India"}</span>
                          {job.is_remote && <span className="remote-badge">🌐 Remote</span>}
                          <span>📅 {formatDate(job.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="job-card-footer">
                      <div className="job-tags">
                        {Array.isArray(job.skills) &&
                          job.skills.slice(0, 3).map((skill, index) => (
                            <span key={index} className="skill-tag">
                              {skill}
                            </span>
                          ))}
                      </div>
                      <Link to={`/jobs/${job.id}`} className="job-apply-link">
                        View Position →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="jobseeker-footer">
            <p>© {new Date().getFullYear()} UDAAN Careers. All rights reserved.</p>
            <span>Empowering India's Career Aspirations</span>
          </footer>
        </div>
      </main>
    </div>
  );
}