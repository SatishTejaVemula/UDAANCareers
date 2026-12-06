
import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

import "./JobSeekerDashboard.css";
import "./SavedJobs.css";

const NAVIGATION_ITEMS = [
  { label: "Overview", path: "/job-seeker/dashboard", icon: "grid" },
  { label: "Find Jobs", path: "/jobs", icon: "search" },
  { label: "My Profile", path: "/profile", icon: "user" },
  { label: "Saved Jobs", path: "/saved-jobs", icon: "bookmark" },
  { label: "My Applications", path: "/my-applications", icon: "briefcase" },
  { label: "Resume Generator", path: "/resume-generator", icon: "file-text" }, 
];

function Icon({ name, className = "" }) {
  const icons = {
    grid: "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z",
    search: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
    user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
    bookmark: "M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z",
    briefcase: "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
    "file-text": "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
    compass: "M12 2a10 10 0 100 20 10 10 0 000-20zm3.5 6.5l-2 5-5 2 2-5 5-2z",
    logout: "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
  };

  return (
    <svg
      className={`icon ${className}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name] || ""} />
    </svg>
  );
}

function getJobFromSavedItem(item) {
  return item?.job || item;
}

function getJobId(item) {
  const job = getJobFromSavedItem(item);
  return job?.id ?? item?.job_id ?? item?.jobId;
}

function getSavedJobsArray(response) {
  const data = response?.data ?? response;

  const jobs =
    data?.jobs ??
    data?.savedJobs ??
    data?.data?.jobs ??
    data?.data?.savedJobs ??
    [];

  return Array.isArray(jobs) ? jobs : [];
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

export default function SavedJobs() {
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState(null);

  const displayName =
    profile?.full_name ||
    user?.full_name ||
    user?.name ||
    "Job Seeker";

  // Load saved jobs
  const loadSavedJobs = useCallback(async () => {
    if (!token) {
      setError("Please log in to view your saved jobs.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/career/saved", { token });

      setSavedJobs(getSavedJobsArray(response));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load your saved jobs."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Load profile information for the topbar
  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!token) return;

      try {
        const response = await apiRequest("/profiles/me", { token });

        if (active) {
          const data = response?.data;
          setProfile(data?.profile || data || null);
        }
      } catch (err) {
        console.error("Unable to load profile information:", err);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    loadSavedJobs();
  }, [loadSavedJobs]);

  // Remove saved job
  async function removeSavedJob(jobId) {
    if (!token || !jobId) return;

    if (removingId !== null) return;

    try {
      setRemovingId(jobId);

      await apiRequest(`/career/saved/${jobId}`, {
        token,
        method: "DELETE",
      });

      setSavedJobs((previous) =>
        previous.filter(
          (item) => Number(getJobId(item)) !== Number(jobId)
        )
      );
    } catch (err) {
      alert(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to remove saved job."
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="jobseeker-dashboard">
      {/* SIDEBAR */}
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

      {/* MAIN CONTENT */}
      <main className="jobseeker-main">
        {/* TOPBAR */}
        <header className="jobseeker-topbar">
          <div className="topbar-title">
            <span className="topbar-label">CAREER HUB</span>
            <h2>Saved Jobs</h2>
          </div>

          <div className="topbar-actions">
            <div
              className="dashboard-user"
              onClick={() => navigate("/profile")}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter") navigate("/profile");
              }}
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

        {/* SAVED JOBS CONTENT */}
        <div className="saved-jobs-content">
          <section className="saved-jobs-heading">
            <div>
              <h1>Saved Jobs</h1>
              <p>
                Keep track of opportunities that interest you.
                Apply whenever you are ready.
              </p>
            </div>

            <div className="saved-jobs-count">
              <Icon name="bookmark" />
              {savedJobs.length} Saved{" "}
              {savedJobs.length === 1 ? "Job" : "Jobs"}
            </div>
          </section>

          {error && (
            <div className="dashboard-error" role="alert">
              <span>⚠️</span>
              <p>{error}</p>

              <button
                type="button"
                className="secondary-button"
                onClick={loadSavedJobs}
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="dashboard-loading-skeleton">
              <div className="spinner"></div>
              <span>Loading your saved jobs...</span>
            </div>
          ) : savedJobs.length === 0 && !error ? (
            <section className="saved-jobs-empty">
              <div className="saved-jobs-empty-icon">
                <Icon name="bookmark" />
              </div>

              <h2>No saved jobs yet</h2>

              <p>
                You haven't saved any opportunities yet. Explore available
                jobs and click the Save Job button to add them here.
              </p>

              <Link to="/jobs" className="find-jobs-button">
                Explore Jobs
                <Icon name="chevronRight" />
              </Link>
            </section>
          ) : (
            <section className="saved-jobs-list">
              {savedJobs.map((item) => {
                const job = getJobFromSavedItem(item);
                const jobId = getJobId(item);

                if (!jobId) return null;

                return (
                  <article className="saved-job-card" key={jobId}>
                    <div className="saved-job-card-content">
                      <div className="saved-job-avatar">
                        {(job.company_name ||
                          job.company?.name ||
                          "C")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="saved-job-information">
                        <h2>{job.title || "Untitled Job"}</h2>

                        <p className="saved-job-company">
                          {job.company_name ||
                            job.company?.name ||
                            "Company"}
                        </p>

                        <div className="saved-job-meta">
                          <span>
                            📍 {job.location || job.state || "India"}
                          </span>

                          <span>
                            💼 {formatJobType(job.job_type)}
                          </span>

                          <span>
                            📅 {formatDate(job.created_at)}
                          </span>

                          {job.is_remote && (
                            <span className="remote-badge">
                              Remote
                            </span>
                          )}
                        </div>

                        {Array.isArray(job.required_skills) &&
                          job.required_skills.length > 0 && (
                            <div className="saved-job-skills">
                              {job.required_skills.map((skill, index) => (
                                <span key={`${skill}-${index}`}>
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                      </div>

                      <div className="saved-job-actions">
                        <Link
                          to={`/jobs/${jobId}`}
                          className="saved-view-button"
                        >
                          View Job
                        </Link>

                        <button
                          type="button"
                          className="saved-remove-button"
                          disabled={removingId === jobId}
                          onClick={() => removeSavedJob(jobId)}
                        >
                          {removingId === jobId
                            ? "Removing..."
                            : "Remove"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* FOOTER */}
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
