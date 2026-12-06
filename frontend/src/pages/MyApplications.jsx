
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./JobSeekerDashboard.css";
import "./MyApplications.css";

const NAVIGATION_ITEMS = [
  { label: "Overview", path: "/job-seeker/dashboard", icon: "grid" },
  { label: "Find Jobs", path: "/jobs", icon: "search" },
  { label: "My Profile", path: "/profile", icon: "user" },
  { label: "Saved Jobs", path: "/saved-jobs", icon: "bookmark" },
  { label: "My Applications", path: "/my-applications", icon: "briefcase" },
  { label: "Resume Generator", path: "/resume-generator", icon: "file-text" }, 
];

const STATUSES = [
  "APPLIED",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
];

function Icon({ name }) {
  const paths = {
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
    compass: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m16 8-2.5 5.5L8 16l2.5-5.5z" />
      </>
    ),
    logout: <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />,
  };

  return (
    <svg
      className="sidebar-icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.grid}
    </svg>
  );
}

function getApplicationJob(application) {
  return application?.job || application;
}

function getApplicationTitle(application) {
  const job = getApplicationJob(application);
  return job?.title || application?.job_title || "Job";
}

function getApplicationCompany(application) {
  const job = getApplicationJob(application);

  return (
    job?.company_name ||
    job?.company?.name ||
    application?.company_name ||
    "Company"
  );
}

function getApplicationLocation(application) {
  const job = getApplicationJob(application);

  return (
    job?.location ||
    application?.location ||
    "Location not specified"
  );
}

function formatStatus(status) {
  return (status || "APPLIED").replaceAll("_", " ");
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getApplicationsFromResponse(response) {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.applications)) return data.applications;
  if (Array.isArray(data?.data?.applications)) return data.data.applications;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

export default function MyApplications() {
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [profileHeadline, setProfileHeadline] = useState("");
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const displayName =
    user?.full_name ||
    user?.name ||
    user?.email ||
    "Job Seeker";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  async function loadApplications() {
    if (!token) {
      setError("Please log in to view your applications.");
      setApplications([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/career/applications", {
        token,
      });

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to load applications."
        );
      }

      setApplications(getApplicationsFromResponse(response));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load your applications."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, [token]);

  async function updateStatus(applicationId, status) {
    if (!token || updatingId !== null) return;

    try {
      setUpdatingId(applicationId);
      setError("");

      const response = await apiRequest(
        `/career/applications/${applicationId}`,
        {
          method: "PATCH",
          token,
          body: { status },
        }
      );

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to update application status."
        );
      }

      setApplications((previous) =>
        previous.map((application) =>
          String(application.id) === String(applicationId)
            ? { ...application, status }
            : application
        )
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update application status."
      );
    } finally {
      setUpdatingId(null);
    }
  }
  useEffect(() => {
  const loadProfileHeadline = async () => {
    try {
      const response = await apiRequest("/profiles/me", { token });

      const responseData = response?.data ?? response;
      const profile = responseData?.profile ?? responseData;

      setProfileHeadline(profile?.headline || "");
    } catch (error) {
      console.error("Failed to load profile headline:", error);
    }
  };

  if (token) {
    loadProfileHeadline();
  }
}, [token]);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const counts = {
    total: applications.length,
    applied: applications.filter(
      (item) => item.status === "APPLIED"
    ).length,
    interview: applications.filter(
      (item) => item.status === "INTERVIEW"
    ).length,
    offers: applications.filter(
      (item) => item.status === "OFFER"
    ).length,
  };

  return (
    <div className="jobseeker-dashboard">
      {/* SIDEBAR */}
      <aside className="jobseeker-sidebar">
        <Link
          to="/job-seeker/dashboard"
          className="jobseeker-brand"
        >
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
              location.pathname === item.path ||
              (item.path !== "/job-seeker/dashboard" &&
                location.pathname.startsWith(`${item.path}/`));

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

      {/* MAIN CONTENT */}
      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div className="topbar-title">
            <span className="topbar-label">
              CAREER HUB
            </span>

            <h2>My Applications</h2>
          </div>

          <div className="topbar-actions">
            <div
              className="dashboard-user"
              onClick={() => navigate("/profile")}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/profile");
                }
              }}
            >
              <div className="user-avatar">
                {initials || "U"}
              </div>

              <div className="user-details">
                <strong>{displayName}</strong>
                <span>{profileHeadline || "Add your professional headline"}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="jobseeker-content tracking-dashboard-content">
          <div className="tracking-page-heading">
            <div>
              <p className="tracking-eyebrow">
                CAREER TRACKER
              </p>

              <h1>My Applications</h1>

              <p>
                Keep track of your job applications and update their
                progress as you move through the hiring process.
              </p>
            </div>

            <Link
              to="/jobs"
              className="tracking-primary-button"
            >
              + Find More Jobs
            </Link>
          </div>

          {error && (
            <div className="tracking-error" role="alert">
              <span>{error}</span>

              <button
                type="button"
                onClick={loadApplications}
                disabled={loading}
              >
                {loading ? "Loading..." : "Retry"}
              </button>
            </div>
          )}

          {loading ? (
            <div className="tracking-loading">
              Loading your applications...
            </div>
          ) : (
            <>
              {/* STATISTICS */}
              <div className="tracking-stats">
                <article className="tracking-stat-card">
                  <span className="tracking-stat-label">
                    Total Applications
                  </span>

                  <strong>{counts.total}</strong>

                  <span className="tracking-stat-note">
                    All tracked applications
                  </span>
                </article>

                <article className="tracking-stat-card">
                  <span className="tracking-stat-label">
                    Applied
                  </span>

                  <strong>{counts.applied}</strong>

                  <span className="tracking-stat-note">
                    Waiting for a response
                  </span>
                </article>

                <article className="tracking-stat-card">
                  <span className="tracking-stat-label">
                    Interviews
                  </span>

                  <strong>{counts.interview}</strong>

                  <span className="tracking-stat-note">
                    Interview stage
                  </span>
                </article>

                <article className="tracking-stat-card">
                  <span className="tracking-stat-label">
                    Offers
                  </span>

                  <strong>{counts.offers}</strong>

                  <span className="tracking-stat-note">
                    Offers received
                  </span>
                </article>
              </div>

              {/* APPLICATION LIST HEADING */}
              <div className="tracking-list-heading">
                <div>
                  <h2>Application History</h2>
                  <p>
                    Your submitted job applications appear here.
                  </p>
                </div>

                <span>
                  {applications.length} application(s)
                </span>
              </div>

              {/* EMPTY STATE */}
              {applications.length === 0 && !error && (
                <section className="tracking-empty">
                  <div className="tracking-empty-icon">
                    ▤
                  </div>

                  <h2>No applications yet</h2>

                  <p>
                    When you complete an external job application
                    and confirm it in UDAAN, it will appear here.
                  </p>

                  <Link
                    to="/jobs"
                    className="tracking-primary-button"
                  >
                    Explore Jobs
                  </Link>
                </section>
              )}

              {/* APPLICATION CARDS */}
              <section className="application-list">
                {applications.map((application) => {
                  const applicationId = application.id;
                  const title = getApplicationTitle(application);
                  const company = getApplicationCompany(application);
                  const locationText =
                    getApplicationLocation(application);
                  const status = application.status || "APPLIED";

                  return (
                    <article
                      className="application-card"
                      key={applicationId}
                    >
                      <div className="application-card-main">
                        <div className="application-company-mark">
                          {company.charAt(0).toUpperCase()}
                        </div>

                        <div className="application-card-information">
                          <h2>{title}</h2>

                          <p className="application-company">
                            {company}
                          </p>

                          <p className="application-location">
                            <span>⌖</span> {locationText}
                          </p>
                        </div>

                        <span
                          className={`application-status status-${status.toLowerCase()}`}
                        >
                          {formatStatus(status)}
                        </span>
                      </div>

                      <div className="application-card-footer">
                        <span className="application-applied-date">
                          Applied on: {formatDate(application.applied_at)}
                        </span>

                        <label className="application-status-control">
                          <span>Update status</span>

                          <select
                            value={status}
                            disabled={updatingId === applicationId}
                            onChange={(event) =>
                              updateStatus(
                                applicationId,
                                event.target.value
                              )
                            }
                          >
                            {STATUSES.map((item) => (
                              <option value={item} key={item}>
                                {formatStatus(item)}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </article>
                  );
                })}
              </section>
            </>
          )}
        </div>

        <footer className="jobseeker-footer">
          <span>
            © {new Date().getFullYear()} UDAAN Careers
          </span>

          <span>
            Building opportunities for everyone.
          </span>
        </footer>
      </main>
    </div>
  );
}
