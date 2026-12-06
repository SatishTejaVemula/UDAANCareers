
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

import "./JobSeekerDashboard.css";
import "./JobSearch.css";

const NAVIGATION_ITEMS = [
  { label: "Overview", path: "/job-seeker/dashboard", icon: "grid" },
  { label: "Find Jobs", path: "/jobs", icon: "search" },
  { label: "My Profile", path: "/profile", icon: "user" },
  { label: "Saved Jobs", path: "/saved-jobs", icon: "bookmark" },
  { label: "My Applications", path: "/my-applications", icon: "briefcase" },
  { label: "Resume Generator", path: "/resume-generator", icon: "file-text" }, 
];

const FILTERS = [
  { value: "all", label: "All opportunities" },
  { value: "private", label: "Private sector" },
  { value: "government", label: "Government" },
  { value: "internship", label: "Internships" },
];

const ICONS = {
  grid: "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6z M14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6z M4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2z M14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z",
  search: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
  user: "M16 7a4 4 0 11-8 0 4 4 0 018 0z M12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  bookmark: "M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z",
  briefcase: "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  "file-text": "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  compass: "M12 2a10 10 0 100 20 10 10 0 000-20zm3.5 6.5l-2 5-5 2 2-5 5-2z",
  logout: "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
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
      <path d={ICONS[name] || ICONS.grid} />
    </svg>
  );
}

function formatJobType(type) {
  if (!type) return "Not specified";

  return String(type)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatSalary(min, max) {
  if (
    (min === null || min === undefined || min === "") &&
    (max === null || max === undefined || max === "")
  ) {
    return "Salary not disclosed";
  }

  const formatAmount = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount));

  if (min && max) {
    return `${formatAmount(min)} - ${formatAmount(max)} / year`;
  }

  if (min) return `From ${formatAmount(min)} / year`;

  return `Up to ${formatAmount(max)} / year`;
}

function getLocation(job) {
  const parts = [job.location, job.state].filter(Boolean);

  if (job.is_remote) {
    return parts.length ? `${parts.join(", ")} · Remote` : "Remote";
  }

  return parts.length ? parts.join(", ") : "Location not specified";
}

function getJobSkills(job) {
  if (Array.isArray(job.required_skills)) {
    return job.required_skills;
  }

  if (typeof job.required_skills === "string") {
    return job.required_skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
  }

  return [];
}

function getCompanyName(job) {
  if (typeof job.company_name === "string") return job.company_name;
  if (typeof job.company === "string") return job.company;
  if (typeof job.company?.name === "string") return job.company.name;
  return "Company not specified";
}

function getInitials(name) {
  return String(name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export default function JobSearch() {
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const displayName =
    profile?.full_name ||
    user?.full_name ||
    user?.name ||
    user?.email ||
    "Job Seeker";

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!token) return;

      try {
        const response = await apiRequest("/profiles/me", { token });
        const data = response?.data;

        if (active) {
          setProfile(data?.profile || data || null);
        }
      } catch (err) {
        console.error("Unable to load profile:", err);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    let active = true;

    async function loadJobs() {
      try {
        setLoading(true);
        setError("");

        const response = await apiRequest("/jobs");

        if (!response?.success) {
          throw new Error(
            response?.message || "Unable to load job opportunities."
          );
        }

        if (active) {
          const jobList = response?.data?.jobs;
          setJobs(Array.isArray(jobList) ? jobList : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load jobs.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadJobs();

    return () => {
      active = false;
    };
  }, []);

  const filteredJobs = useMemo(() => {
    const searchKeyword = keyword.trim().toLowerCase();
    const searchLocation = jobLocation.trim().toLowerCase();

    return jobs.filter((job) => {
      const skills = getJobSkills(job);

      const searchableText = [
        job.title,
        getCompanyName(job),
        job.category,
        job.description,
        ...skills,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesKeyword =
        !searchKeyword || searchableText.includes(searchKeyword);

      const matchesLocation =
        !searchLocation ||
        getLocation(job).toLowerCase().includes(searchLocation);

      const sector = String(job.sector || "").toLowerCase();
      const jobType = String(job.job_type || "").toLowerCase();

      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "private" && sector === "private") ||
        (activeFilter === "government" && sector === "government") ||
        (activeFilter === "internship" && jobType === "internship");

      return matchesKeyword && matchesLocation && matchesFilter;
    });
  }, [jobs, keyword, jobLocation, activeFilter]);

  const counts = useMemo(
    () => ({
      all: jobs.length,
      private: jobs.filter(
        (job) => String(job.sector).toLowerCase() === "private"
      ).length,
      government: jobs.filter(
        (job) => String(job.sector).toLowerCase() === "government"
      ).length,
      internship: jobs.filter(
        (job) => String(job.job_type).toLowerCase() === "internship"
      ).length,
    }),
    [jobs]
  );

  function clearSearch() {
    setKeyword("");
    setJobLocation("");
    setActiveFilter("all");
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
                location.pathname === item.path ? "active" : ""
              }`}
            >
              <Icon name={item.icon} className="sidebar-icon" />
              <span>{item.label}</span>
            </Link>
          ))}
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

      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div className="topbar-title">
            <span className="topbar-label">CAREER HUB</span>
            <h2>Find Jobs</h2>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="job-search-profile-button"
              onClick={() => navigate("/profile")}
            >
              <div className="user-avatar">{getInitials(displayName)}</div>
              <div className="user-details">
                <strong>{displayName}</strong>
                <span>{profile?.headline || "Job Seeker"}</span>
              </div>
            </button>
          </div>
        </header>

        <div className="jobseeker-content job-search-content">
          {/* HERO */}
          <section className="job-search-hero">
            <div className="job-search-hero-content">
              <span className="job-search-eyebrow">
                YOUR NEXT CHAPTER STARTS HERE
              </span>

              <h1>
                Find work that
                <br />
                <span>moves you forward.</span>
              </h1>

              <p>
                Discover opportunities, explore new career paths and find
                roles that match your skills.
              </p>
            </div>

            <div className="job-search-hero-decoration" aria-hidden="true">
              <div className="hero-decoration-circle">
                <Icon name="briefcase" />
              </div>
              <span className="hero-decoration-dot dot-one" />
              <span className="hero-decoration-dot dot-two" />
              <span className="hero-decoration-dot dot-three" />
            </div>

            <div className="job-search-hero-form">
              <label className="job-search-field">
                <Icon name="search" />
                <span className="job-search-field-content">
                  <span>What are you looking for?</span>
                  <input
                    type="search"
                    placeholder="Job title, company or skill"
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                  />
                </span>
              </label>

              <span className="job-search-field-divider" />

              <label className="job-search-field">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                <span className="job-search-field-content">
                  <span>Where?</span>
                  <input
                    type="search"
                    placeholder="City, state or remote"
                    value={jobLocation}
                    onChange={(event) => setJobLocation(event.target.value)}
                  />
                </span>
              </label>

              <button
                type="button"
                className="job-search-submit"
                onClick={() => {
                  document
                    .querySelector(".job-search-results")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Search Jobs
                <span>→</span>
              </button>
            </div>
          </section>

          {/* QUICK STATS */}
          <section className="job-search-stats">
            <div className="job-search-stat">
              <span className="job-search-stat-icon blue">
                <Icon name="briefcase" />
              </span>
              <div>
                <strong>{loading ? "—" : counts.all}</strong>
                <span>Available jobs</span>
              </div>
            </div>

            <div className="job-search-stat">
              <span className="job-search-stat-icon orange">
                <Icon name="grid" />
              </span>
              <div>
                <strong>{loading ? "—" : counts.private}</strong>
                <span>Private sector</span>
              </div>
            </div>

            <div className="job-search-stat">
              <span className="job-search-stat-icon green">
                <Icon name="file-text" />
              </span>
              <div>
                <strong>{loading ? "—" : counts.government}</strong>
                <span>Government jobs</span>
              </div>
            </div>

            <div className="job-search-stat">
              <span className="job-search-stat-icon purple">
                <Icon name="compass" />
              </span>
              <div>
                <strong>{loading ? "—" : counts.internship}</strong>
                <span>Internships</span>
              </div>
            </div>
          </section>

          {/* RESULTS */}
          <section className="job-search-results">
            <div className="job-search-section-heading">
              <div>
                <span className="job-search-section-eyebrow">
                  EXPLORE OPPORTUNITIES
                </span>
                <h2>Discover your next opportunity</h2>
                <p>
                  Browse roles and find the right opportunity for your career.
                </p>
              </div>

              <span className="job-search-result-count">
                {loading ? "Loading..." : `${filteredJobs.length} results`}
              </span>
            </div>

            <div className="job-search-filter-bar">
              <div className="job-search-filter-tabs">
                {FILTERS.map((filter) => (
                  <button
                    type="button"
                    key={filter.value}
                    className={
                      activeFilter === filter.value ? "active" : ""
                    }
                    onClick={() => setActiveFilter(filter.value)}
                  >
                    {filter.label}
                    <span>{counts[filter.value]}</span>
                  </button>
                ))}
              </div>

              {(keyword || jobLocation || activeFilter !== "all") && (
                <button
                  type="button"
                  className="job-search-reset"
                  onClick={clearSearch}
                >
                  Clear filters
                </button>
              )}
            </div>

            {loading && (
              <div className="job-search-state">
                <div className="job-search-loader" />
                <h3>Finding opportunities for you</h3>
                <p>Please wait while we load the latest jobs.</p>
              </div>
            )}

            {!loading && error && (
              <div className="job-search-state job-search-error" role="alert">
                <h3>Unable to load jobs</h3>
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                >
                  Try Again
                </button>
              </div>
            )}

            {!loading && !error && filteredJobs.length === 0 && (
              <div className="job-search-state">
                <div className="job-search-empty-icon">
                  <Icon name="search" />
                </div>
                <h3>No matching opportunities</h3>
                <p>
                  Try a different keyword or location, or clear your filters.
                </p>
                <button type="button" onClick={clearSearch}>
                  Clear all filters
                </button>
              </div>
            )}

            {!loading && !error && filteredJobs.length > 0 && (
              <div className="job-search-grid">
                {filteredJobs.map((job) => {
                  const skills = getJobSkills(job);
                  const isGovernment =
                    String(job.sector).toLowerCase() === "government";

                  return (
                    <article className="job-search-card" key={job.id}>
                      <div className="job-search-card-header">
                        <div className="job-search-company-mark">
                          {getCompanyName(job).charAt(0).toUpperCase()}
                        </div>

                        <div className="job-search-company-info">
                          <strong>{getCompanyName(job)}</strong>
                          <span>{job.category || "Career opportunity"}</span>
                        </div>

                        <span
                          className={`job-search-sector ${
                            isGovernment ? "government" : "private"
                          }`}
                        >
                          {isGovernment ? "Government" : "Private"}
                        </span>
                      </div>

                      <div className="job-search-card-body">
                        <h3>{job.title || "Untitled opportunity"}</h3>

                        <div className="job-search-card-meta">
                          <span>
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                              <circle cx="12" cy="10" r="2.5" />
                            </svg>
                            {getLocation(job)}
                          </span>

                          <span>
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <rect x="3" y="7" width="18" height="14" rx="2" />
                              <path d="M8 7V4h8v3M3 12h18" />
                            </svg>
                            {formatJobType(job.job_type)}
                          </span>
                        </div>

                        <p className="job-search-description">
                          {job.description ||
                            "View this opportunity to learn more about the role and its requirements."}
                        </p>

                        {skills.length > 0 && (
                          <div className="job-search-skills">
                            {skills.slice(0, 4).map((skill, index) => (
                              <span key={`${skill}-${index}`}>{skill}</span>
                            ))}

                            {skills.length > 4 && (
                              <span className="more-skills">
                                +{skills.length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="job-search-card-footer">
                        <div className="job-search-salary">
                          <span>Salary</span>
                          <strong>
                            {formatSalary(job.salary_min, job.salary_max)}
                          </strong>
                        </div>

                        <Link
                          to={`/jobs/${job.id}`}
                          className="job-search-view-button"
                        >
                          View Details
                          <span>→</span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <footer className="jobseeker-footer">
            <p>
              © {new Date().getFullYear()} UDAAN Careers. All rights reserved.
            </p>
            <span>Empowering India's Career Aspirations</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
