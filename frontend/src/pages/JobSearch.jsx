import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import "./JobSearch.css";

const navigationItems = [
  { label: "Overview", path: "/job-seeker/dashboard", icon: "⌂" },
  { label: "Find Jobs", path: "/jobs", icon: "⌕" },
  { label: "My Profile", path: "/profile", icon: "♙" },
  { label: "Saved Jobs", path: "/saved-jobs", icon: "♡" },
  { label: "My Applications", path: "/my-applications", icon: "▤" },
  { label: "Resume Generator", path: "/resume-generator", icon: "▧" },
  { label: "Opportunity Pathway", path: "/opportunity-pathway", icon: "↗" },
];

const filters = [
  ["all", "All Jobs"],
  ["private", "Private Jobs"],
  ["government", "Government Jobs"],
  ["internship", "Internships"],
];

function formatJobType(type) {
  if (!type) return "Not specified";

  return type
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatSalary(min, max) {
  if (!min && !max) return "Salary not disclosed";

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
    return parts.length
      ? `${parts.join(", ")} · Remote`
      : "Remote";
  }

  return parts.length ? parts.join(", ") : "Location not specified";
}

export default function JobSearch() {
  const { user, token, logout } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedJob, setSelectedJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const displayName =
    user?.full_name || user?.name || user?.email || "User";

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
          setJobs(response?.data?.jobs || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load jobs.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadJobs();

    return () => {
      active = false;
    };
  }, []);

  const filteredJobs = useMemo(() => {
    const searchKeyword = keyword.trim().toLowerCase();
    const searchLocation = location.trim().toLowerCase();

    return jobs.filter((job) => {
      const searchableText = [
        job.title,
        job.company_name,
        job.category,
        job.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesKeyword =
        !searchKeyword || searchableText.includes(searchKeyword);

      const matchesLocation =
        !searchLocation ||
        getLocation(job).toLowerCase().includes(searchLocation);

      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "private" && job.sector === "private") ||
        (activeFilter === "government" &&
          job.sector === "government") ||
        (activeFilter === "internship" &&
          job.job_type === "internship");

      return matchesKeyword && matchesLocation && matchesFilter;
    });
  }, [jobs, keyword, location, activeFilter]);

  return (
    <div className="jobseeker-dashboard">
      <aside className="jobseeker-sidebar">
        <Link to="/job-seeker/dashboard" className="jobseeker-brand">
          <span className="brand-mark">U</span>
          <span>
            <strong>UDAAN</strong>
            <small>CAREERS</small>
          </span>
        </Link>

        <div className="sidebar-label">JOB SEEKER MENU</div>

        <nav className="jobseeker-navigation">
          {navigationItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-link ${
                item.path === "/jobs" ? "active" : ""
              }`}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <Link to="/job-seeker/dashboard" className="sidebar-link">
            <span className="sidebar-icon">←</span>
            <span>Back to Dashboard</span>
          </Link>

          <button
            type="button"
            className="sidebar-link logout-link"
            onClick={logout}
          >
            <span className="sidebar-icon">↪</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div>
            <span className="topbar-label">JOB SEEKER PORTAL</span>
            <h2>Find Jobs</h2>
          </div>

          <div className="dashboard-user">
            <div className="user-avatar">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{displayName}</strong>
              <span>Job Seeker</span>
            </div>
          </div>
        </header>

        <div className="jobseeker-content">
          <section className="job-search-heading">
            <span className="welcome-label">EXPLORE OPPORTUNITIES</span>
            <h1>Find your next opportunity</h1>
            <p>
              Search private-sector jobs, government opportunities and
              internships published on UDAAN Careers.
            </p>
          </section>

          <section className="job-search-panel">
            <label>
              Job title, company or skill
              <input
                type="search"
                placeholder="e.g. Software Developer, Java, DevOps"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
              />
            </label>

            <label>
              Location
              <input
                type="search"
                placeholder="e.g. Hyderabad, Vijayawada, Remote"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setKeyword("");
                setLocation("");
                setActiveFilter("all");
              }}
            >
              Clear Search
            </button>
          </section>

          <section className="job-search-results">
            <div className="job-search-title">
              <div>
                <h2>Available Opportunities</h2>
                <p>
                  {loading
                    ? "Loading jobs..."
                    : `${filteredJobs.length} opportunities found`}
                </p>
              </div>
            </div>

            <div className="job-search-filters">
              {filters.map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={activeFilter === value ? "active" : ""}
                  onClick={() => setActiveFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            {loading && (
              <div className="job-search-message">
                Loading published opportunities...
              </div>
            )}

            {!loading && error && (
              <div className="job-search-error" role="alert">
                {error}
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                >
                  Try Again
                </button>
              </div>
            )}

            {!loading && !error && filteredJobs.length === 0 && (
              <div className="job-search-message">
                <h3>No matching jobs found</h3>
                <p>Try changing your keyword, location or category.</p>
              </div>
            )}

            {!loading && !error && (
              <div className="job-search-grid">
                {filteredJobs.map((job) => (
                  <article className="job-search-card" key={job.id}>
                    <div className="job-search-card-top">
                      <span>
                        {job.sector === "government"
                          ? "Government"
                          : "Private Sector"}
                      </span>
                      <span>{formatJobType(job.job_type)}</span>
                    </div>

                    <h3>{job.title}</h3>

                    <p className="job-search-company">
                      {job.company_name || "Company not specified"}
                    </p>

                    <div className="job-search-meta">
                      <p>Location: {getLocation(job)}</p>
                      <p>Category: {job.category || "General"}</p>
                      <p>
                        Salary: {formatSalary(job.salary_min, job.salary_max)}
                      </p>
                    </div>

                    <p className="job-search-description">
                      {job.description ||
                        "View the job details for more information."}
                    </p>

                    <button
                      type="button"
                      className="job-search-details-button"
                      onClick={() => setSelectedJob(job)}
                    >
                      View Details →
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {selectedJob && (
        <div
          className="job-search-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedJob(null);
            }
          }}
        >
          <section
            className="job-search-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-search-modal-title"
          >
            <button
              type="button"
              className="job-search-modal-close"
              onClick={() => setSelectedJob(null)}
              aria-label="Close job details"
            >
              ×
            </button>

            <span className="welcome-label">
              {selectedJob.sector === "government"
                ? "GOVERNMENT OPPORTUNITY"
                : "PRIVATE SECTOR OPPORTUNITY"}
            </span>

            <h2 id="job-search-modal-title">{selectedJob.title}</h2>
            <p>{selectedJob.company_name || "Company not specified"}</p>

            <hr />

            <p><strong>Location:</strong> {getLocation(selectedJob)}</p>
            <p>
              <strong>Employment type:</strong>{" "}
              {formatJobType(selectedJob.job_type)}
            </p>
            <p>
              <strong>Salary:</strong>{" "}
              {formatSalary(selectedJob.salary_min, selectedJob.salary_max)}
            </p>
            <p>
              <strong>Category:</strong>{" "}
              {selectedJob.category || "Not specified"}
            </p>

            <h3>Job Description</h3>
            <p className="modal-description">
              {selectedJob.description || "No description provided."}
            </p>

            <h3>Eligibility Requirements</h3>
            <p className="modal-description">
              {selectedJob.eligibility || "Not specified."}
            </p>

            {(selectedJob.application_url || selectedJob.source_url) && (
              <a
                className="job-search-details-button"
                href={
                  selectedJob.application_url || selectedJob.source_url
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Proceed to Application ↗
              </a>
            )}
          </section>
        </div>
      )}
    </div>
  );
}