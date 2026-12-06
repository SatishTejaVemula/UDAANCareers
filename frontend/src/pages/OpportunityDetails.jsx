import React, { useEffect, useMemo, useState } from "react";
import {
    Link,
    useLocation,
    useNavigate,
    useParams,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

import "./JobSeekerDashboard.css";
import "./OpportunityDetails.css";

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

function unwrap(response) {
    let data = response?.data ?? response;

    if (data?.data) {
        data = data.data;
    }

    return data;
}

function getSkills(value) {
    if (Array.isArray(value)) {
        return value
            .map((item) => {
                if (typeof item === "string") return item.trim();

                return String(item?.name || item?.skill || "").trim();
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

function getCompanyName(job) {
    return (
        job?.company_name ||
        job?.company?.name ||
        (typeof job?.company === "string" ? job.company : "") ||
        "Company not specified"
    );
}

function getLocation(job) {
    return (
        [job?.location, job?.city, job?.state]
            .filter(Boolean)
            .join(", ") || "Location not specified"
    );
}

function formatJobType(value) {
    if (!value) return "Not specified";

    return String(value)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
    if (!value) return "Recently posted";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Recently posted";
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function getApplicationUrl(job) {
    return (
        job?.application_url ||
        job?.apply_url ||
        job?.external_url ||
        job?.application_link ||
        ""
    );
}

function getDescription(job) {
    return (
        job?.description ||
        job?.job_description ||
        job?.overview ||
        "The employer has not provided a detailed job description."
    );
}

export default function OpportunityDetails() {
    const { jobId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [profileHeadline, setProfileHeadline] = useState("");
    // Hooks must remain inside the component.
    const { user, token, logout } = useAuth();

    const [job, setJob] = useState(null);
    const [profile, setProfile] = useState(null);
    const [saved, setSaved] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    function handleLogout() {
        logout();
        navigate("/login");
    }

    useEffect(() => {
        let active = true;

        async function loadOpportunity() {
            setLoading(true);
            setError("");

            try {
                const jobResponse = await apiRequest(`/jobs/${jobId}`);

                if (!active) return;

                const jobData = unwrap(jobResponse);
                setJob(jobData?.job || jobData);

                if (token) {
                    const [profileResponse, savedResponse] =
                        await Promise.all([
                            apiRequest("/profiles/me", { token }),
                            apiRequest("/career/saved", { token }),
                        ]);

                    if (!active) return;

                    const profileData = unwrap(profileResponse);
                    const savedData = unwrap(savedResponse);

                    setProfile(profileData?.profile || profileData);

                    const savedJobs =
                        savedData?.jobs ||
                        savedData?.savedJobs ||
                        [];

                    const isSaved = savedJobs.some(
                        (item) =>
                            Number(
                                item.job_id ??
                                item.job?.id ??
                                item.id
                            ) === Number(jobId)
                    );

                    setSaved(isSaved);
                } else {
                    setProfile(null);
                    setSaved(false);
                }
            } catch (err) {
                if (active) {
                    setError(
                        err.message ||
                        "Unable to load this opportunity."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadOpportunity();

        return () => {
            active = false;
        };
    }, [jobId, token]);

    const profileSkills = useMemo(
        () => getSkills(profile?.skills),
        [profile]
    );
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

    const requiredSkills = useMemo(
        () => getSkills(job?.required_skills),
        [job]
    );

    const skillAnalysis = useMemo(() => {
        const normalizedProfileSkills = new Set(
            profileSkills.map((skill) => skill.toLowerCase())
        );

        const matched = requiredSkills.filter((skill) =>
            normalizedProfileSkills.has(skill.toLowerCase())
        );

        const missing = requiredSkills.filter(
            (skill) =>
                !normalizedProfileSkills.has(skill.toLowerCase())
        );

        const percentage =
            requiredSkills.length > 0
                ? Math.round(
                    (matched.length / requiredSkills.length) * 100
                )
                : 0;

        return {
            matched,
            missing,
            percentage,
        };
    }, [profileSkills, requiredSkills]);

    async function handleSaveJob() {
        if (!token) {
            navigate("/login");
            return;
        }

        setSaving(true);
        setError("");

        try {
            await apiRequest(`/career/saved/${jobId}`, {
                token,
                method: saved ? "DELETE" : "POST",
            });

            setSaved((previous) => !previous);
        } catch (err) {
            setError(
                err.message || "Unable to update saved job."
            );
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="opportunity-page-state">
                <div className="opportunity-spinner" />
                <p>Loading opportunity details...</p>
            </div>
        );
    }

    if (error && !job) {
        return (
            <div className="opportunity-page-state">
                <div className="opportunity-state-icon">!</div>
                <h2>Unable to load opportunity</h2>
                <p>{error}</p>

                <button
                    type="button"
                    onClick={() =>
                        navigate("/job-seeker/dashboard")
                    }
                >
                    Back to Dashboard
                </button>
            </div>
        );
    }

    if (!job) {
        return (
            <div className="opportunity-page-state">
                <h2>Opportunity not found</h2>
                <p>
                    This job may have been removed or is no longer
                    available.
                </p>
                <Link to="/jobs">Explore other jobs</Link>
            </div>
        );
    }

    const company = getCompanyName(job);
    const applicationUrl = getApplicationUrl(job);

    const displayName =
        profile?.full_name ||
        user?.full_name ||
        user?.name ||
        "Job Seeker";

    return (
        <div className="opportunity-layout">
            {/* SIDEBAR */}
            <aside className="jobseeker-sidebar">
                <Link
                    to="/job-seeker/dashboard"
                    className="jobseeker-brand"
                >
                    <span className="brand-mark">U</span>

                    <span className="brand-text">
                        <strong>UDAAN</strong>
                        <small>CAREERS</small>
                    </span>
                </Link>

                <div className="sidebar-label">
                    PORTAL NAVIGATION
                </div>

                <nav className="jobseeker-navigation">
                    {NAVIGATION_ITEMS.map((item) => {
                        const isActive =
                            item.path === "/job-seeker/dashboard" ||
                            location.pathname === item.path;

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`sidebar-link ${isActive ? "active" : ""
                                    }`}
                            >
                                <Icon name={item.icon} className="icon" />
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
                        <span className="icon">↪</span>
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <div className="opportunity-details-page">
                <header className="opportunity-page-header">
                    <Link
                        to="/job-seeker/dashboard"
                        className="opportunity-page-brand"
                    >
                        <span className="opportunity-page-brand-mark">
                            U
                        </span>

                        <span>
                            <strong>UDAAN</strong>
                            <small>CAREERS</small>
                        </span>
                    </Link>

                    <div className="opportunity-header-actions">
                        

                        <Link
                            to="/profile"
                            className="opportunity-user-link"
                        >
                            <span className="opportunity-user-avatar">
                                {displayName.charAt(0).toUpperCase()}
                            </span>

                            <div className="user-details">
                                <strong>{displayName}</strong>
                                <span>{profileHeadline || "Add your professional headline"}</span>
                            </div>
                        </Link>
                    </div>
                </header>

                <main className="opportunity-details-container">
                    {error && (
                        <div
                            className="opportunity-inline-error"
                            role="alert"
                        >
                            {error}
                        </div>
                    )}

                    {/* BREADCRUMB */}
                    <div className="opportunity-breadcrumb">
                        <Link to="/job-seeker/dashboard">
                            Dashboard
                        </Link>

                        <span>/</span>

                        <Link to="/jobs">Find Jobs</Link>

                        <span>/</span>

                        <span>Opportunity Details</span>
                    </div>

                    {/* JOB HERO */}
                    <section className="opportunity-hero">
                        <div className="opportunity-hero-main">
                            <div className="opportunity-company-logo">
                                {company.charAt(0).toUpperCase()}
                            </div>

                            <div className="opportunity-hero-copy">
                                <span className="opportunity-eyebrow">
                                    UDAAN OPPORTUNITY SPOTLIGHT
                                </span>

                                <h1>
                                    {job.title || "Untitled Position"}
                                </h1>

                                <h2>{company}</h2>

                                <div className="opportunity-hero-meta">
                                    <span>
                                        ⌖ {getLocation(job)}
                                    </span>

                                    <span>
                                        ◷ {formatJobType(job.job_type)}
                                    </span>

                                    <span>
                                        ▦ {formatDate(job.created_at)}
                                    </span>

                                    {job.is_remote && (
                                        <span className="opportunity-remote">
                                            Remote
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="opportunity-hero-actions">
                            <button
                                type="button"
                                className={`opportunity-save-button ${saved ? "is-saved" : ""
                                    }`}
                                onClick={handleSaveJob}
                                disabled={saving}
                            >
                                {saving
                                    ? "Saving..."
                                    : saved
                                        ? "✓ Saved"
                                        : "☆ Save Job"}
                            </button>

                            {applicationUrl ? (
                                <a
                                    href={applicationUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="opportunity-apply-button"
                                >
                                    Apply on Employer Website ↗
                                </a>
                            ) : (
                                <button
                                    type="button"
                                    className="opportunity-apply-button unavailable"
                                    disabled
                                    title="The employer has not provided an application link."
                                >
                                    Application Link Unavailable
                                </button>
                            )}
                        </div>
                    </section>

                    {/* CONTENT GRID */}
                    <div className="opportunity-content-grid">
                        <div className="opportunity-main-column">
                            {/* ABOUT */}
                            <section className="opportunity-panel">
                                <div className="opportunity-panel-heading">
                                    <div>
                                        <span className="opportunity-section-kicker">
                                            THE ROLE
                                        </span>

                                        <h2>
                                            About this opportunity
                                        </h2>
                                    </div>
                                </div>

                                <p className="opportunity-description">
                                    {getDescription(job)}
                                </p>
                            </section>

                            {/* REQUIRED SKILLS */}
                            <section className="opportunity-panel">
                                <div className="opportunity-panel-heading">
                                    <div>
                                        <span className="opportunity-section-kicker">
                                            REQUIREMENTS
                                        </span>

                                        <h2>
                                            Skills required for this role
                                        </h2>
                                    </div>

                                    <span className="opportunity-count">
                                        {requiredSkills.length} Skills
                                    </span>
                                </div>

                                {requiredSkills.length > 0 ? (
                                    <div className="opportunity-required-skills">
                                        {requiredSkills.map((skill) => (
                                            <span key={skill}>
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="opportunity-muted">
                                        The employer has not listed
                                        specific required skills.
                                    </p>
                                )}
                            </section>

                            {/* SKILL MATCH */}
                            <section className="opportunity-panel skill-match-panel">
                                <div className="opportunity-panel-heading">
                                    <div>
                                        <span className="opportunity-section-kicker">
                                            YOUR PROFILE
                                        </span>

                                        <h2>Your skill match</h2>

                                        <p>
                                            We compare the job requirements
                                            with the skills in your UDAAN
                                            profile.
                                        </p>
                                    </div>
                                </div>

                                {requiredSkills.length === 0 ? (
                                    <div className="opportunity-match-empty">
                                        <p>
                                            A skill-match score cannot be
                                            calculated because this job has
                                            no listed required skills.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="opportunity-match-summary">
                                            <div
                                                className="opportunity-match-circle"
                                                style={{
                                                    "--match-progress": `${skillAnalysis.percentage}%`,
                                                }}
                                            >
                                                <div>
                                                    <strong>
                                                        {skillAnalysis.percentage}%
                                                    </strong>

                                                    <span>Match</span>
                                                </div>
                                            </div>

                                            <div className="opportunity-match-stats">
                                                <div>
                                                    <strong className="match-number">
                                                        {skillAnalysis.matched.length}
                                                    </strong>

                                                    <span>
                                                        Matched skills
                                                    </span>
                                                </div>

                                                <div>
                                                    <strong className="missing-number">
                                                        {skillAnalysis.missing.length}
                                                    </strong>

                                                    <span>
                                                        Skills to develop
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {skillAnalysis.matched.length > 0 && (
                                            <div className="opportunity-skill-group">
                                                <h3>
                                                    Skills you already have
                                                </h3>

                                                <div className="opportunity-match-tags">
                                                    {skillAnalysis.matched.map(
                                                        (skill) => (
                                                            <span
                                                                className="matched-skill"
                                                                key={skill}
                                                            >
                                                                ✓ {skill}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {skillAnalysis.missing.length > 0 && (
                                            <div className="opportunity-skill-group">
                                                <h3>
                                                    Skills you need to develop
                                                </h3>

                                                <div className="opportunity-match-tags">
                                                    {skillAnalysis.missing.map(
                                                        (skill) => (
                                                            <span
                                                                className="missing-skill"
                                                                key={skill}
                                                            >
                                                                + {skill}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </section>

                            {/* LEARNING RESOURCES */}
                            {skillAnalysis.missing.length > 0 && (
                                <section className="opportunity-panel learning-panel">
                                    <div className="opportunity-panel-heading">
                                        <div>
                                            <span className="opportunity-section-kicker">
                                                KEEP LEARNING
                                            </span>

                                            <h2>
                                                Build your missing skills
                                            </h2>

                                            <p>
                                                Explore learning resources
                                                for the skills this employer
                                                is looking for.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="opportunity-learning-list">
                                        {skillAnalysis.missing.map((skill) => {
                                            const youtubeUrl =
                                                `https://www.youtube.com/results?search_query=${encodeURIComponent(
                                                    `${skill} tutorial for beginners`
                                                )}`;

                                            return (
                                                <div
                                                    className="opportunity-learning-item"
                                                    key={skill}
                                                >
                                                    <div className="learning-skill-icon">
                                                        ▶
                                                    </div>

                                                    <div className="learning-skill-copy">
                                                        <strong>
                                                            {skill}
                                                        </strong>

                                                        <span>
                                                            Beginner tutorials
                                                            and learning videos
                                                        </span>
                                                    </div>

                                                    <a
                                                        href={youtubeUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="learning-resource-link"
                                                    >
                                                        Learn on YouTube ↗
                                                    </a>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}
                        </div>

                        {/* RIGHT COLUMN */}
                        <aside className="opportunity-side-column">
                            <section className="opportunity-panel opportunity-overview-panel">
                                <span className="opportunity-section-kicker">
                                    JOB OVERVIEW
                                </span>

                                <h2>Position details</h2>

                                <div className="opportunity-overview-row">
                                    <span>Employment type</span>

                                    <strong>
                                        {formatJobType(job.job_type)}
                                    </strong>
                                </div>

                                <div className="opportunity-overview-row">
                                    <span>Workplace</span>

                                    <strong>
                                        {job.is_remote
                                            ? "Remote"
                                            : "On-site / Not specified"}
                                    </strong>
                                </div>

                                <div className="opportunity-overview-row">
                                    <span>Sector</span>

                                    <strong>
                                        {job.sector ||
                                            job.category ||
                                            "Not specified"}
                                    </strong>
                                </div>

                                <div className="opportunity-overview-row">
                                    <span>Location</span>

                                    <strong>{getLocation(job)}</strong>
                                </div>

                                <div className="opportunity-overview-row">
                                    <span>Posted</span>

                                    <strong>
                                        {formatDate(job.created_at)}
                                    </strong>
                                </div>

                                {job.salary && (
                                    <div className="opportunity-overview-row">
                                        <span>Salary</span>

                                        <strong>{job.salary}</strong>
                                    </div>
                                )}
                            </section>

                            {/* RESUME CARD */}
                            <section className="opportunity-resume-card">
                                <div className="resume-card-icon">✦</div>

                                <span className="opportunity-section-kicker">
                                    PERSONALIZED FOR THIS ROLE
                                </span>

                                <h2>
                                    Build a resume for this opportunity
                                </h2>

                                <p>
                                    Use your profile information and this
                                    job's requirements to create a
                                    role-focused resume.
                                </p>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            `/resume-generator?jobId=${jobId}`
                                        )
                                    }
                                    className="opportunity-resume-button"
                                >
                                    Generate Tailored Resume →
                                </button>
                            </section>

                            {/* CAREER TIP */}
                            <section className="opportunity-tip-card">
                                <strong>UDAAN Career Tip</strong>

                                <p>
                                    Review the required skills before
                                    applying. Update your profile with
                                    accurate skills and experience so your
                                    resume reflects your actual
                                    qualifications.
                                </p>
                            </section>
                        </aside>
                    </div>

                    <footer className="opportunity-details-footer">
                        <span>
                            © {new Date().getFullYear()} UDAAN Careers
                        </span>

                        <span>
                            Empowering India's Career Aspirations
                        </span>
                    </footer>
                </main>
            </div>
        </div>
    );
}
