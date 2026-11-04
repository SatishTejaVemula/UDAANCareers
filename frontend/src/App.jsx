
import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { apiRequest } from "./services/api";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import Profile from "./pages/Profile";
import EmployerDashboard from "./pages/EmployerDashboard";
import JobSeekerDashboard from "./pages/JobSeekerDashboard";
import "./App.css";

const categories = [
  {
    icon: "🏢",
    title: "Private Jobs",
    description: "Explore opportunities across leading industries.",
    filter: "private",
  },
  {
    icon: "🏛️",
    title: "Government Jobs",
    description: "Discover public-sector recruitment opportunities.",
    filter: "government",
  },
  {
    icon: "🎓",
    title: "Fresher Jobs",
    description: "Find internships and entry-level opportunities.",
    filter: "fresher",
  },
  {
    icon: "💻",
    title: "IT & Technology",
    description: "Explore software, cloud and technology careers.",
    filter: "it",
  },
];

const filters = [
  ["all", "All Jobs"],
  ["private", "Private Jobs"],
  ["government", "Government Jobs"],
  ["fresher", "Fresher Jobs"],
  ["it", "IT & Technology"],
];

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
    labels[type.toLowerCase()] ||
    type.replaceAll("_", " ").replace(/\b\w/g, (char) =>
      char.toUpperCase()
    )
  );
}

function formatSalary(min, max) {
  if (!min && !max) return "Salary not disclosed";

  const formatAmount = (amount) => {
    const value = Number(amount);

    if (Number.isNaN(value)) return amount;

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (min && max) {
    return `${formatAmount(min)} - ${formatAmount(max)} / year`;
  }

  if (min) return `From ${formatAmount(min)} / year`;

  return `Up to ${formatAmount(max)} / year`;
}

function formatDate(date) {
  if (!date) return "Not specified";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not specified";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getJobLocation(job) {
  const parts = [job.location, job.state].filter(Boolean);

  if (job.is_remote) {
    return parts.length
      ? `${parts.join(", ")} · Remote available`
      : "Remote";
  }

  return parts.length ? parts.join(", ") : "Location not specified";
}

function isFresherJob(job) {
  const searchableText = [
    job.title,
    job.description,
    job.eligibility,
    job.category,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return (
    searchableText.includes("fresher") ||
    searchableText.includes("intern") ||
    searchableText.includes("graduate trainee") ||
    searchableText.includes("entry level") ||
    searchableText.includes("entry-level")
  );
}

function isITJob(job) {
  const searchableText = [
    job.title,
    job.category,
    job.description,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return [
    "software",
    "developer",
    "development",
    "technology",
    "information technology",
    "programming",
    "frontend",
    "backend",
    "full stack",
    "cloud",
    "devops",
    "data science",
    "cyber security",
    "computer",
  ].some((keyword) => searchableText.includes(keyword));
}

function HomePage() {
  const [jobs, setJobs] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");

  const [activeFilter, setActiveFilter] = useState("all");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchPerformed, setSearchPerformed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState(null);

  const [selectedJob, setSelectedJob] = useState(null);

  // Fetch published jobs from the backend.
  async function fetchJobs() {
    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/jobs");

      if (!response?.success) {
        throw new Error(
          response?.message || "Unable to retrieve job listings."
        );
      }

      const fetchedJobs = response?.data?.jobs;

      if (!Array.isArray(fetchedJobs)) {
        throw new Error("The server returned an unexpected jobs response.");
      }

      setJobs(fetchedJobs);
      setPagination(response?.data?.pagination || null);
    } catch (err) {
      console.error("Job fetching error:", err);

      setError(
        err.message || "Unable to connect to the UDAAN Careers server."
      );

      setJobs([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchJobs();
  }, []);

  // Filter real jobs received from the backend.
  const filteredJobs = useMemo(() => {
    const searchText = keyword.trim().toLowerCase();
    const searchLocation = location.trim().toLowerCase();

    return jobs.filter((job) => {
      const title = (job.title || "").toLowerCase();
      const company = (job.company_name || "").toLowerCase();
      const category = (job.category || "").toLowerCase();
      const description = (job.description || "").toLowerCase();
      const jobLocation = getJobLocation(job).toLowerCase();

      const matchesKeyword =
        !searchText ||
        title.includes(searchText) ||
        company.includes(searchText) ||
        category.includes(searchText) ||
        description.includes(searchText);

      const matchesLocation =
        !searchLocation ||
        jobLocation.includes(searchLocation);

      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "private" && job.sector === "private") ||
        (activeFilter === "government" &&
          job.sector === "government") ||
        (activeFilter === "fresher" && isFresherJob(job)) ||
        (activeFilter === "it" && isITJob(job));

      return matchesKeyword && matchesLocation && matchesFilter;
    });
  }, [jobs, keyword, location, activeFilter]);

  function scrollToJobs() {
    document.getElementById("jobs")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function handleSearch(event) {
    event.preventDefault();
    setSearchPerformed(true);
    scrollToJobs();
  }

  function selectCategory(filter) {
    setActiveFilter(filter);
    setSearchPerformed(true);
    setMobileMenuOpen(false);
    scrollToJobs();
  }

  function resetSearch() {
    setKeyword("");
    setLocation("");
    setActiveFilter("all");
    setSearchPerformed(false);
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  // Close the job details dialog with Escape.
  useEffect(() => {
    if (!selectedJob) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSelectedJob(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedJob]);

  const applicationUrl = selectedJob?.application_url;
  const sourceUrl = selectedJob?.source_url;
  const externalUrl = applicationUrl || sourceUrl;

  return (
    <div className="app">

      {/* Independent platform notice */}
      <div className="notice">
        UDAAN Careers is an independent job discovery platform and is not a
        government website.
      </div>

      {/* Navigation */}
      <header className="navbar">

        <a
          className="brand"
          href="#home"
          aria-label="UDAAN Careers home"
          onClick={closeMobileMenu}
        >
          <span className="brand-mark">U</span>

          <span>
            <strong>UDAAN Careers</strong>
            <small>Explore. Apply. Grow.</small>
          </span>
        </a>

        <button
          className="mobile-menu-button"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((previous) => !previous)}
        >
          {mobileMenuOpen ? "✕" : "☰"}
        </button>

        <nav className={`nav-links ${mobileMenuOpen ? "open" : ""}`}>
          <a href="#home" onClick={closeMobileMenu}>Home</a>
          <a href="#jobs" onClick={closeMobileMenu}>Find Jobs</a>
          <a href="#categories" onClick={closeMobileMenu}>Categories</a>
          <a href="#leadership" onClick={closeMobileMenu}>Leadership</a>
          <a href="#government" onClick={closeMobileMenu}>
            Government Jobs
          </a>
        </nav>

        <div className="nav-actions">
          <button
            className="login-button"
            type="button"
            onClick={() => {
              window.location.href = "/login";
            }}
          >
            Log In
          </button>

          <button
            className="register-button"
            type="button"
            onClick={() => {
              window.location.href = "/register";
            }}
          >
            Register
          </button>
        </div>
      </header>

      <main>

        {/* Hero section */}
        <section className="hero" id="home">

          <span className="eyebrow">
            YOUR CAREER, YOUR FUTURE
          </span>

          <h1>
            Find opportunities.
            <br />
            <span>Build your future.</span>
          </h1>

          <p className="hero-description">
            Discover private-sector jobs, government recruitment notices,
            internships and career opportunities from across India.
          </p>

          {/* Search */}
          <form className="search-panel" onSubmit={handleSearch}>

            <label className="search-field">
              <span>Job title or keyword</span>

              <input
                type="search"
                placeholder="e.g. Software Developer"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
              />
            </label>

            <label className="search-field">
              <span>Location</span>

              <input
                type="search"
                placeholder="e.g. Hyderabad or Remote"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
              />
            </label>

            <button type="submit" className="search-button">
              Search Jobs →
            </button>

          </form>

          <p className="popular">
            Popular searches:

            <button
              type="button"
              onClick={() => {
                setKeyword("Software Developer");
                setSearchPerformed(true);
                scrollToJobs();
              }}
            >
              Software Developer
            </button>

            <button
              type="button"
              onClick={() => {
                setKeyword("Intern");
                setSearchPerformed(true);
                scrollToJobs();
              }}
            >
              Internships
            </button>

            <button
              type="button"
              onClick={() => selectCategory("government")}
            >
              Government Jobs
            </button>
          </p>

        </section>

        {/* Public leadership information - UDAAN Careers is an independent platform */}
        <section className="leadership-section" id="leadership">
          <div className="section-heading leadership-heading">
            <div>
              <span className="eyebrow">LEADERSHIP &amp; GOVERNANCE</span>
              <h2>Leadership of India &amp; Andhra Pradesh</h2>
            </div>
            <p>Public leadership across national and state governance.</p>
          </div>

          <div className="leadership-grid">
            <article className="leader-card">
              <div className="leader-photo-wrap">
                <img
                  className="leader-photo"
                  src="https://www.pmindia.gov.in/wp-content/uploads/2025/12/02.jpg"
                  alt="Narendra Modi"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="leader-info">
                <h3>Narendra Modi</h3>
                <p>Prime Minister of India</p>
                <a href="https://www.pmindia.gov.in/en/" target="_blank" rel="noreferrer">
                  Official profile
                </a>
              </div>
            </article>

            <article className="leader-card">
              <div className="leader-photo-wrap">
                <img
                  className="leader-photo"
                  src="https://commons.wikimedia.org/wiki/Special:FilePath/The_portrait_of_CM_Shri_Nara_Chandrababu_Naidu.jpg"
                  alt="Nara Chandrababu Naidu"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="leader-info">
                <h3>N. Chandrababu Naidu</h3>
                <p>Chief Minister of Andhra Pradesh</p>
                <a href="https://www.ap.gov.in/" target="_blank" rel="noreferrer">
                  Andhra Pradesh Government
                </a>
              </div>
            </article>

            <article className="leader-card">
              <div className="leader-photo-wrap">
                <img
                  className="leader-photo"
                  src="https://commons.wikimedia.org/wiki/Special:FilePath/The_portrait_of_Pawan_Kalyan_(2024).jpg"
                  alt="Pawan Kalyan"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="leader-info">
                <h3>Pawan Kalyan</h3>
                <p>Deputy Chief Minister of Andhra Pradesh</p>
                <a href="https://www.ap.gov.in/" target="_blank" rel="noreferrer">
                  Andhra Pradesh Government
                </a>
              </div>
            </article>

            <article className="leader-card">
              <div className="leader-photo-wrap">
                <img
                  className="leader-photo"
                  src="https://commons.wikimedia.org/wiki/Special:FilePath/Nara_Lokesh_at_CII_Partnership_Summit_2025,_Visakhapatnam.jpg"
                  alt="Nara Lokesh"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="leader-info">
                <h3>Nara Lokesh</h3>
                <p>Minister for IT, Electronics &amp; Communications, Andhra Pradesh</p>
                <a href="https://itec.ap.gov.in/" target="_blank" rel="noreferrer">
                  AP IT Department
                </a>
              </div>
            </article>
          </div>

          <p className="leadership-disclaimer">
            Public-information display only. UDAAN Careers is an independent job
            platform and is not affiliated with, operated by, or endorsed by any
            government authority or the individuals shown.
          </p>
        </section>

        {/* Categories */}
        <section className="section" id="categories">

          <div className="section-heading">
            <div>
              <span className="eyebrow">EXPLORE OPPORTUNITIES</span>
              <h2>Find the right path for you</h2>
            </div>

            <p>
              Explore opportunities that match your career goals.
            </p>
          </div>

          <div className="category-grid">

            {categories.map((category) => (
              <button
                className={`category-card ${
                  activeFilter === category.filter ? "selected" : ""
                }`}
                key={category.title}
                type="button"
                onClick={() => selectCategory(category.filter)}
              >
                <span className="category-icon">
                  {category.icon}
                </span>

                <h3>{category.title}</h3>

                <p>{category.description}</p>

                <span className="category-link">
                  Explore opportunities →
                </span>
              </button>
            ))}

          </div>
        </section>

        {/* Jobs section */}
        <section className="section jobs-section" id="jobs">

          <div className="section-heading">

            <div>
              <span className="eyebrow">
                OPPORTUNITIES TO EXPLORE
              </span>

              <h2>
                {searchPerformed
                  ? "Search results"
                  : "Featured opportunities"}
              </h2>

              <p className="results-count">
                {loading
                  ? "Loading opportunities..."
                  : `${filteredJobs.length} opportunities found`}
              </p>
            </div>

            <button
              className="view-all"
              type="button"
              onClick={resetSearch}
            >
              View all opportunities →
            </button>

          </div>

          {/* Filters */}
          <div className="filter-tabs">

            {filters.map(([filter, label]) => (
              <button
                type="button"
                key={filter}
                className={activeFilter === filter ? "active" : ""}
                onClick={() => selectCategory(filter)}
              >
                {label}
              </button>
            ))}

          </div>

          {/* Loading state */}
          {loading && (
            <div className="loading-state" role="status">
              <div
                style={{
                  width: "34px",
                  height: "34px",
                  border: "4px solid #dce3eb",
                  borderTopColor: "#153b66",
                  borderRadius: "50%",
                  animation: "udaan-spin 0.8s linear infinite",
                  margin: "0 auto 16px",
                }}
              />

              <p>Fetching opportunities from UDAAN Careers...</p>

              <style>
                {`
                  @keyframes udaan-spin {
                    to { transform: rotate(360deg); }
                  }
                `}
              </style>
            </div>
          )}

          {/* API error state */}
          {!loading && error && (
            <div
              className="error-state"
              role="alert"
              style={{
                padding: "28px",
                margin: "20px 0",
                textAlign: "center",
                background: "#fff5f5",
                border: "1px solid #fecaca",
                borderRadius: "12px",
              }}
            >
              <h3>Unable to load job opportunities</h3>

              <p style={{ margin: "10px 0", color: "#991b1b" }}>
                {error}
              </p>

              <button
                type="button"
                className="details-button"
                onClick={fetchJobs}
              >
                Try Again
              </button>
            </div>
          )}

          {/* Actual jobs from PostgreSQL */}
          {!loading && !error && (
            <>
              <div className="job-grid">

                {filteredJobs.map((job) => (
                  <article className="job-card" key={job.id}>

                    <div className="job-card-top">

                      <span className="job-category">
                        {job.sector === "government"
                          ? "Government"
                          : "Private Sector"}
                      </span>

                      <span className="job-type">
                        {formatJobType(job.job_type)}
                      </span>

                    </div>

                    <h3>{job.title}</h3>

                    <p className="company">
                      {job.company_name || "Company not specified"}
                    </p>

                    <p className="job-detail">
                      <span>⌖</span> {getJobLocation(job)}
                    </p>

                    <p className="job-detail">
                      <span>▣</span> {job.category || "General"}
                    </p>

                    <p className="job-detail">
                      <span>₹</span>{" "}
                      {formatSalary(job.salary_min, job.salary_max)}
                    </p>

                    <p className="job-description">
                      {job.description ||
                        "Please view the job details for more information."}
                    </p>

                    <button
                      className="details-button"
                      type="button"
                      onClick={() => setSelectedJob(job)}
                    >
                      View details →
                    </button>

                  </article>
                ))}

              </div>

              {/* Empty state */}
              {filteredJobs.length === 0 && (
                <div className="empty-state">

                  <h3>
                    {jobs.length === 0
                      ? "No published opportunities available"
                      : "No matching opportunities found"}
                  </h3>

                  <p>
                    {jobs.length === 0
                      ? "New opportunities will appear here when employers publish jobs."
                      : "Try another job title, location or category."}
                  </p>

                  <button
                    type="button"
                    onClick={resetSearch}
                  >
                    Clear filters
                  </button>

                </div>
              )}
            </>
          )}

          {/* Pagination information from backend */}
          {!loading && !error && pagination && (
            <p
              className="results-count"
              style={{ marginTop: "20px", textAlign: "center" }}
            >
              Showing page {pagination.page} of {pagination.totalPages}
              {" · "}
              {pagination.total} published opportunities
            </p>
          )}

          <p className="demo-note">
            Job information is provided by employers and recruitment sources.
            Always review eligibility, deadlines and application details before
            applying.
          </p>

        </section>

        {/* Government recruitment section */}
        <section className="government-banner" id="government">

          <div className="government-content">

            <span className="eyebrow">
              GOVERNMENT RECRUITMENT
            </span>

            <h2>
              Stay informed about public-sector opportunities.
            </h2>

            <p>
              Explore recruitment notifications, eligibility criteria,
              important dates and official application websites.
            </p>

          </div>

          <a
            className="official-link"
            href="https://www.ncs.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Visit National Career Service ↗
          </a>

        </section>

        {/* CTA */}
        <section className="cta-section">

          <span className="eyebrow">
            TAKE THE NEXT STEP
          </span>

          <h2>Your next opportunity starts here.</h2>

          <p>
            Create your applicant profile and prepare to discover opportunities
            that match your skills and ambitions.
          </p>

          <button
            className="register-button"
            type="button"
            onClick={() => {
              window.location.href = "/register";
            }}
          >
            Create Your Account →
          </button>

        </section>

      </main>

      {/* Footer */}
      <footer className="footer">

        <div className="footer-main">

          <div>
            <strong>UDAAN Careers</strong>

            <p>
              An independent platform for discovering career opportunities
              across India.
            </p>
          </div>

          <div className="footer-links">
            <a href="#home">Home</a>
            <a href="#jobs">Find Jobs</a>
            <a href="#categories">Categories</a>
            <a href="#government">Government Jobs</a>
          </div>

        </div>

        <div className="footer-bottom">

          <small>
            © {new Date().getFullYear()} UDAAN Careers. All rights reserved.
          </small>

          <small>
            Not affiliated with or endorsed by the Government of India.
          </small>

        </div>

      </footer>

      {/* Job details modal */}
      {selectedJob && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedJob(null);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(7, 31, 56, 0.72)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            overflowY: "auto",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-modal-title"
            style={{
              background: "#ffffff",
              width: "100%",
              maxWidth: "680px",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "14px",
              padding: "28px",
              position: "relative",
              boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
            }}
          >
            <button
              type="button"
              aria-label="Close job details"
              onClick={() => setSelectedJob(null)}
              style={{
                position: "absolute",
                top: "16px",
                right: "18px",
                border: "none",
                background: "transparent",
                fontSize: "26px",
                color: "#153b66",
              }}
            >
              ×
            </button>

            <span
              style={{
                color: "#c87516",
                fontWeight: 700,
                fontSize: "12px",
                textTransform: "uppercase",
              }}
            >
              {selectedJob.sector === "government"
                ? "Government opportunity"
                : "Private sector opportunity"}
            </span>

            <h2
              id="job-modal-title"
              style={{
                marginTop: "12px",
                marginBottom: "8px",
                paddingRight: "25px",
              }}
            >
              {selectedJob.title}
            </h2>

            <p style={{ color: "#64748b", marginBottom: "20px" }}>
              {selectedJob.company_name || "Company not specified"}
            </p>

            <hr style={{ border: 0, borderTop: "1px solid #dce3eb" }} />

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "18px",
                margin: "22px 0",
              }}
            >
              <div>
                <strong>Location</strong>
                <p>{getJobLocation(selectedJob)}</p>
              </div>

              <div>
                <strong>Employment type</strong>
                <p>{formatJobType(selectedJob.job_type)}</p>
              </div>

              <div>
                <strong>Category</strong>
                <p>{selectedJob.category || "Not specified"}</p>
              </div>

              <div>
                <strong>Salary</strong>
                <p>
                  {formatSalary(
                    selectedJob.salary_min,
                    selectedJob.salary_max
                  )}
                </p>
              </div>

              <div>
                <strong>Application deadline</strong>
                <p>{formatDate(selectedJob.application_deadline)}</p>
              </div>

              <div>
                <strong>Remote work</strong>
                <p>{selectedJob.is_remote ? "Available" : "Not specified"}</p>
              </div>
            </div>

            <hr style={{ border: 0, borderTop: "1px solid #dce3eb" }} />

            <h3 style={{ marginTop: "22px", marginBottom: "10px" }}>
              Job Description
            </h3>

            <p style={{ whiteSpace: "pre-wrap", color: "#475569" }}>
              {selectedJob.description || "No description provided."}
            </p>

            <h3 style={{ marginTop: "22px", marginBottom: "10px" }}>
              Eligibility Requirements
            </h3>

            <p style={{ whiteSpace: "pre-wrap", color: "#475569" }}>
              {selectedJob.eligibility || "Eligibility information not provided."}
            </p>

            {externalUrl ? (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="details-button"
                style={{
                  display: "inline-block",
                  marginTop: "24px",
                  textAlign: "center",
                  textDecoration: "none",
                }}
              >
                {applicationUrl
                  ? "Proceed to Application ↗"
                  : "Visit Recruitment Source ↗"}
              </a>
            ) : (
              <p
                style={{
                  marginTop: "24px",
                  padding: "14px",
                  background: "#fff7ed",
                  color: "#9a5410",
                  borderRadius: "8px",
                }}
              >
                An application link has not yet been provided for this
                opportunity. Please contact the employer for application
                details.
              </p>
            )}

          </section>
        </div>
      )}

    </div>
  );
}

function ProtectedRoute({ allowedRoles, children }) {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) {
    return (
      <div className="route-loading" role="status">
        Checking your account...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    if (user?.role === "employer") {
      return <Navigate to="/employer/dashboard" replace />;
    }

    if (user?.role === "job_seeker") {
      return <Navigate to="/job-seeker/dashboard" replace />;
    }

    return <Navigate to="/" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRoles={["job_seeker"]}>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/employer/dashboard"
        element={
          <ProtectedRoute allowedRoles={["employer"]}>
            <EmployerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/job-seeker/dashboard"
        element={
          <ProtectedRoute allowedRoles={["job_seeker"]}>
            <JobSeekerDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
