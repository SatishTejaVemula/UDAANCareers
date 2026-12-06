
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./EmployerDashboard.css";

const EMPTY_COMPANY = {
  name: "",
  description: "",
  website: "",
  industry: "",
  city: "",
  state: "",
};

const EMPTY_JOB = {
  company_id: "",
  title: "",
  description: "",
  job_type: "full_time",
  sector: "private",
  category: "",
  location: "",
  state: "",
  is_remote: false,
  salary_min: "",
  salary_max: "",
  eligibility: "",
  application_url: "",
  source_url: "",
  required_skills: "",
  application_deadline: "",
};

function getErrorMessage(error) {
  return error?.message || "Something went wrong. Please try again.";
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// COMPANY FORM
function CompanyForm({
  initialData,
  onSubmit,
  onCancel,
  submitting,
  editing,
}) {
  const [form, setForm] = useState(() => ({ ...initialData }));

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(form);
  }

  return (
    <form className="employer-form" onSubmit={handleSubmit}>
      <div className="employer-form-grid">
        <label>
          Company name *
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            maxLength={250}
            placeholder="Enter company name"
          />
        </label>

        <label>
          Industry
          <input
            name="industry"
            value={form.industry}
            onChange={handleChange}
            placeholder="e.g. Information Technology"
          />
        </label>

        <label>
          Website
          <input
            name="website"
            type="url"
            value={form.website}
            onChange={handleChange}
            placeholder="https://example.com"
          />
        </label>

        <label>
          City
          <input
            name="city"
            value={form.city}
            onChange={handleChange}
            placeholder="Enter city"
          />
        </label>

        <label>
          State
          <input
            name="state"
            value={form.state}
            onChange={handleChange}
            placeholder="Enter state"
          />
        </label>
      </div>

      <label>
        Company description
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          rows={4}
          placeholder="Describe your company"
        />
      </label>

      <div className="employer-form-actions">
        <button type="submit" disabled={submitting}>
          {submitting
            ? "Saving..."
            : editing
              ? "Update Company"
              : "Register Company"}
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// JOB CREATION FORM
function JobForm({ companies, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_JOB }));

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const payload = {
      ...form,
      company_id: Number(form.company_id),
      salary_min:
        form.salary_min === "" ? null : Number(form.salary_min),
      salary_max:
        form.salary_max === "" ? null : Number(form.salary_max),
      application_deadline: form.application_deadline || null,
      required_skills: [...new Set(
        form.required_skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean)
      )],
    };

    onSubmit(payload);
  }

  return (
    <form className="employer-form" onSubmit={handleSubmit}>
      <div className="employer-form-grid">
        <label>
          Company *
          <select
            name="company_id"
            value={form.company_id}
            onChange={handleChange}
            required
          >
            <option value="">Select your company</option>

            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name} — {company.verification_status}
              </option>
            ))}
          </select>
        </label>

        <label>
          Job title *
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            minLength={3}
            maxLength={250}
            required
            placeholder="e.g. DevOps Engineer"
          />
        </label>

        <label>
          Job sector *
          <select
            name="sector"
            value={form.sector}
            onChange={handleChange}
          >
            <option value="private">Private</option>
            <option value="government">Government</option>
          </select>
        </label>

        <label>
          Job type *
          <select
            name="job_type"
            value={form.job_type}
            onChange={handleChange}
          >
            <option value="full_time">Full Time</option>
            <option value="part_time">Part Time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </select>
        </label>

        <label>
          Category
          <input
            name="category"
            value={form.category}
            onChange={handleChange}
            maxLength={100}
            placeholder="e.g. Software Development"
          />
        </label>

        <label>
          Location
          <input
            name="location"
            value={form.location}
            onChange={handleChange}
            maxLength={150}
            placeholder="e.g. Hyderabad"
          />
        </label>

        <label>
          State
          <input
            name="state"
            value={form.state}
            onChange={handleChange}
            maxLength={100}
            placeholder="e.g. Telangana"
          />
        </label>

        <label>
          Application deadline
          <input
            type="date"
            name="application_deadline"
            value={form.application_deadline}
            onChange={handleChange}
            min={new Date().toISOString().slice(0, 10)}
          />
        </label>

        <label>
          Minimum salary
          <input
            type="number"
            name="salary_min"
            value={form.salary_min}
            onChange={handleChange}
            min="0"
            placeholder="Minimum salary"
          />
        </label>

        <label>
          Maximum salary
          <input
            type="number"
            name="salary_max"
            value={form.salary_max}
            onChange={handleChange}
            min="0"
            placeholder="Maximum salary"
          />
        </label>

        <label>
          Application URL
          <input
            type="url"
            name="application_url"
            value={form.application_url}
            onChange={handleChange}
            required
            placeholder="https://company.com/careers/apply"
          />
        </label>

        <label>
          Source URL {form.sector === "government" ? "*" : ""}
          <input
            type="url"
            name="source_url"
            value={form.source_url}
            onChange={handleChange}
            required={form.sector === "government"}
            placeholder="Official job notification URL"
          />
        </label>
      </div>

      <label>
        Job description *
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          rows={6}
          minLength={20}
          required
          placeholder="Describe the role, responsibilities and requirements..."
        />
      </label>

      <label>
        Required Skills *
        <textarea
          name="required_skills"
          value={form.required_skills}
          onChange={handleChange}
          rows={3}
          required
          placeholder="Java, React, Spring Boot, SQL"
        />
        <small>Enter each required skill separated by a comma.</small>
      </label>

      <label>
        Eligibility
        <textarea
          name="eligibility"
          value={form.eligibility}
          onChange={handleChange}
          rows={3}
          maxLength={5000}
          placeholder="Enter qualifications and eligibility criteria"
        />
      </label>

      <label className="remote-checkbox">
        <input
          type="checkbox"
          name="is_remote"
          checked={form.is_remote}
          onChange={handleChange}
        />
        This is a remote job
      </label>

      <div className="employer-form-actions">
        <button type="submit" disabled={submitting}>
          {submitting ? "Creating..." : "Create Job Draft"}
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// MAIN EMPLOYER DASHBOARD
export default function EmployerDashboard() {
  const { token, user, logout } = useAuth();

  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeForm, setActiveForm] = useState("");
  const [selectedCompany, setSelectedCompany] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [publishingJobId, setPublishingJobId] = useState(null);

  const displayName =
    user?.full_name || user?.name || user?.email || "Employer";

  // LOAD COMPANIES AND JOBS
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [companyResponse, jobResponse] = await Promise.all([
        apiRequest("/companies/my", { token }),
        apiRequest("/jobs/my-jobs", { token }),
      ]);

      setCompanies(
        Array.isArray(companyResponse?.data)
          ? companyResponse.data
          : []
      );

      setJobs(
        Array.isArray(jobResponse?.data?.jobs)
          ? jobResponse.data.jobs
          : []
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const publishedCount = jobs.filter(
    (job) => job.status === "published"
  ).length;

  const draftCount = jobs.filter(
    (job) => job.status === "draft"
  ).length;

  // REGISTER OR UPDATE COMPANY
  async function handleCompanySubmit(formData) {
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const isEditing = Boolean(selectedCompany);

      const response = isEditing
        ? await apiRequest(`/companies/${selectedCompany.id}`, {
            method: "PUT",
            body: formData,
            token,
          })
        : await apiRequest("/companies", {
            method: "POST",
            body: formData,
            token,
          });

      setSuccess(
        response?.message ||
          (isEditing
            ? "Company updated successfully."
            : "Company registered successfully.")
      );

      setActiveForm("");
      setSelectedCompany(null);

      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  // CREATE JOB DRAFT
  async function handleJobSubmit(formData) {
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest("/jobs", {
        method: "POST",
        body: formData,
        token,
      });

      setSuccess(
        response?.message || "Job draft created successfully."
      );

      setActiveForm("");
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  // PUBLISH JOB
  async function handlePublish(jobId) {
    const confirmed = window.confirm(
      "Are you sure you want to publish this job?"
    );

    if (!confirmed) return;

    setPublishingJobId(jobId);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest(
        `/jobs/${jobId}/publish`,
        {
          method: "POST",
          token,
        }
      );

      setSuccess(
        response?.message || "Job published successfully."
      );

      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setPublishingJobId(null);
    }
  }

  function openCompanyEditor(company) {
    setSelectedCompany(company);
    setActiveForm("company");
  }

  function cancelForm() {
    setActiveForm("");
    setSelectedCompany(null);
  }

  if (loading) {
    return (
      <div className="employer-dashboard">
        <header className="employer-site-header">
          <Link to="/" className="employer-brand">
            <span className="employer-brand-mark">U</span>
            <span>
              <strong>UDAAN</strong>
              <small>CAREERS</small>
            </span>
          </Link>
        </header>

        <div className="dashboard-loading">
          Loading employer dashboard...
        </div>

        <footer className="employer-site-footer">
          © {new Date().getFullYear()} UDAAN Careers. All rights reserved.
        </footer>
      </div>
    );
  }

  return (
    <div className="employer-dashboard">
      {/* MAIN HEADER */}
      <header className="employer-site-header">
        <div className="employer-site-header-inner">
          <Link to="/" className="employer-brand">
            <span className="employer-brand-mark">U</span>
            <span>
              <strong>UDAAN</strong>
              <small>CAREERS</small>
            </span>
          </Link>

          <nav className="employer-header-nav">
            <a href="#dashboard-overview">Dashboard</a>
            <a href="#company-management">Companies</a>
            <a href="#job-management">Jobs</a>
          </nav>

          <div className="employer-header-account">
            <div className="employer-header-user">
              <span className="employer-header-avatar">
                {displayName.charAt(0).toUpperCase()}
              </span>

              <span className="employer-header-user-details">
                <strong>{displayName}</strong>
                <small>Employer</small>
              </span>
            </div>

            <button
              type="button"
              className="employer-logout-button"
              onClick={logout}
            >
              <span aria-hidden="true">↪</span>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="employer-dashboard-main">
        <div className="employer-dashboard-container">

          {/* DASHBOARD TITLE */}
          <section
            className="employer-dashboard-header"
            id="dashboard-overview"
          >
            <div>
              <p className="dashboard-eyebrow">EMPLOYER PORTAL</p>
              <h1>Employer Dashboard</h1>
              <p className="dashboard-subtitle">
                Manage your companies and job postings from one place.
              </p>
            </div>

            <div className="employer-user">
              <span className="employer-user-label">Signed in as</span>
              <strong>{user?.email || displayName}</strong>
              <span className="role-label">Employer</span>
            </div>
          </section>

          {/* ALERTS */}
          {error && (
            <div className="dashboard-alert error-alert" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="dashboard-alert success-alert" role="status">
              {success}
            </div>
          )}

          {/* STATISTICS */}
          <section className="dashboard-stats">
            <article className="stat-card">
              <span>Total companies</span>
              <strong>{companies.length}</strong>
            </article>

            <article className="stat-card">
              <span>Total jobs</span>
              <strong>{jobs.length}</strong>
            </article>

            <article className="stat-card">
              <span>Published jobs</span>
              <strong>{publishedCount}</strong>
            </article>

            <article className="stat-card">
              <span>Draft jobs</span>
              <strong>{draftCount}</strong>
            </article>
          </section>

          {/* COMPANY MANAGEMENT */}
          <section
            className="dashboard-section"
            id="company-management"
          >
            <div className="section-heading">
              <div>
                <h2>Company Management</h2>
                <p>Register and manage your company information.</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedCompany(null);
                  setActiveForm("company");
                }}
                disabled={activeForm !== ""}
              >
                + Register Company
              </button>
            </div>

            {activeForm === "company" && (
              <div className="dashboard-form-card">
                <h3>
                  {selectedCompany
                    ? "Edit Company"
                    : "Register New Company"}
                </h3>

                <CompanyForm
                  key={selectedCompany?.id ?? "new-company"}
                  initialData={
                    selectedCompany
                      ? {
                          name: selectedCompany.name || "",
                          description: selectedCompany.description || "",
                          website: selectedCompany.website || "",
                          industry: selectedCompany.industry || "",
                          city: selectedCompany.city || "",
                          state: selectedCompany.state || "",
                        }
                      : EMPTY_COMPANY
                  }
                  onSubmit={handleCompanySubmit}
                  onCancel={cancelForm}
                  submitting={submitting}
                  editing={Boolean(selectedCompany)}
                />
              </div>
            )}

            {companies.length === 0 ? (
              <div className="dashboard-empty">
                <h3>No companies registered</h3>
                <p>
                  Register your company before creating job postings.
                </p>
              </div>
            ) : (
              <div className="company-grid">
                {companies.map((company) => (
                  <article className="company-card" key={company.id}>
                    <div className="company-card-heading">
                      <div>
                        <h3>{company.name}</h3>
                        <p>
                          {company.industry || "Industry not specified"}
                        </p>
                      </div>

                      <span
                        className={`status-badge status-${company.verification_status}`}
                      >
                        {company.verification_status || "pending"}
                      </span>
                    </div>

                    <p className="company-description">
                      {company.description ||
                        "No company description added."}
                    </p>

                    <div className="company-meta">
                      <span>
                        {company.city || "City not specified"}
                        {company.state ? `, ${company.state}` : ""}
                      </span>

                      {company.website && (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Visit website
                        </a>
                      )}
                    </div>

                    <p className="verification-note">
                      {company.verification_status === "verified"
                        ? "Your company is verified. You can publish eligible job drafts."
                        : company.verification_status === "rejected"
                          ? "Your company verification was rejected. Please review your company details and contact the administrator."
                          : "Your company is awaiting administrator verification. You can create drafts while waiting."}
                    </p>

                    <button
                      type="button"
                      className="secondary-button company-edit-button"
                      onClick={() => openCompanyEditor(company)}
                      disabled={activeForm !== ""}
                    >
                      Edit Company
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* JOB MANAGEMENT */}
          <section
            className="dashboard-section"
            id="job-management"
          >
            <div className="section-heading">
              <div>
                <h2>Job Management</h2>
                <p>
                  Create job drafts and manage your published postings.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveForm("job")}
                disabled={activeForm !== "" || companies.length === 0}
                title={
                  companies.length === 0
                    ? "Register a company first"
                    : "Create a job draft"
                }
              >
                + Create Job
              </button>
            </div>

            {activeForm === "job" && (
              <div className="dashboard-form-card">
                <h3>Create Job Draft</h3>

                <p className="form-help-text">
                  New job postings are saved as drafts. Publishing is
                  available only when the selected company is verified.
                </p>

                <JobForm
                  companies={companies}
                  onSubmit={handleJobSubmit}
                  onCancel={cancelForm}
                  submitting={submitting}
                />
              </div>
            )}

            {jobs.length === 0 ? (
              <div className="dashboard-empty">
                <h3>No job postings yet</h3>
                <p>Create your first job draft to get started.</p>
              </div>
            ) : (
              <div className="jobs-table-wrapper">
                <table className="jobs-table">
                  <thead>
                    <tr>
                      <th>Job title</th>
                      <th>Sector</th>
                      <th>Job type</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {jobs.map((job) => {
                      const company = companies.find(
                        (item) =>
                          Number(item.id) === Number(job.company_id)
                      );

                      const canPublish =
                        job.status === "draft" &&
                        company?.verification_status === "verified";

                      return (
                        <tr key={job.id}>
                          <td>
                            <strong>{job.title}</strong>
                            <span className="table-subtitle">
                              {company?.name ||
                                `Company #${job.company_id}`}
                            </span>
                          </td>

                          <td>{job.sector}</td>

                          <td>
                            {job.job_type?.replaceAll("_", " ")}
                          </td>

                          <td>
                            <span
                              className={`status-badge status-${job.status}`}
                            >
                              {job.status}
                            </span>
                          </td>

                          <td>{formatDate(job.created_at)}</td>

                          <td>
                            {job.status === "published" ? (
                              <span className="published-label">
                                Published
                              </span>
                            ) : canPublish ? (
                              <button
                                type="button"
                                className="publish-button"
                                onClick={() => handlePublish(job.id)}
                                disabled={publishingJobId === job.id}
                              >
                                {publishingJobId === job.id
                                  ? "Publishing..."
                                  : "Publish"}
                              </button>
                            ) : (
                              <span className="waiting-label">
                                {company?.verification_status === "rejected"
                                  ? "Company rejected"
                                  : "Awaiting verification"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* REFRESH */}
          <div className="dashboard-refresh">
            <button
              type="button"
              className="secondary-button"
              onClick={loadDashboard}
            >
              Refresh Dashboard
            </button>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="employer-site-footer">
        <div className="employer-footer-inner">
          <div>
            <strong>UDAAN CAREERS</strong>
            <p>Empowering India's Career Aspirations</p>
          </div>

          <div className="employer-footer-links">
            <Link to="/">Home</Link>
            <a href="mailto:support@udaancareers.in">Contact</a>
          </div>

          <p className="employer-copyright">
            © {new Date().getFullYear()} UDAAN Careers. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
