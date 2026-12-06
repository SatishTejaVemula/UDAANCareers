
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./JobSeekerDashboard.css";
import "./Profile.css";

const NAVIGATION_ITEMS = [
  { label: "Overview", path: "/job-seeker/dashboard", icon: "grid" },
  { label: "Find Jobs", path: "/jobs", icon: "search" },
  { label: "My Profile", path: "/profile", icon: "user" },
  { label: "Saved Jobs", path: "/saved-jobs", icon: "bookmark" },
  { label: "My Applications", path: "/my-applications", icon: "briefcase" },
  { label: "Resume Generator", path: "/resume-generator", icon: "file-text" },
];

const INITIAL_FORM = {
  phone: "",
  city: "",
  state: "",
  headline: "",
  summary: "",
  skills: "",
  experience_years: "0",
  education: "",
  experience: [],
  projects: [],
  certifications: [],
  linkedin_url: "",
  github_url: "",
  portfolio_url: "",
};

const SECTION_ITEMS = [
  "Personal information",
  "Professional summary",
  "Education",
  "Experience",
  "Projects",
  "Certifications",
  "Professional links",
];

function Icon({ name, className = "profile-nav-icon", size = 20 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    bookmark: <path d="M6 4h12v17l-6-4-6 4z" />,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V4h8v3M3 12h18" /></>,
    "file-text": <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    logout: <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />,
    plus: <path d="M12 5v14M5 12h14" />,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15z" /><path d="M13 20h7" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.8L8.1 11a16 16 0 0 0 4.9 4.9l1.7-1.9a2 2 0 0 1 1.8-.6l2.8.5a2 2 0 0 1 1.7 2z" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z" /><circle cx="12" cy="10" r="2.5" /></>,
    graduation: <><path d="m2 10 10-6 10 6-10 6z" /><path d="M6 12v5c4 3 8 3 12 0v-5M22 10v6" /></>,
    folder: <><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></>,
    award: <><circle cx="12" cy="8" r="6" /><path d="m8.2 13-1 9 4.8-3 4.8 3-1-9" /></>,
    link: <><path d="M10 13a5 5 0 0 0 7.5.5l3-3A5 5 0 0 0 13.4 3l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3A5 5 0 0 0 10.6 21l1.7-1.7" /></>,
    briefcaseSmall: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V4h8v3" /></>,
  };

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.user}
    </svg>
  );
}

function createExperience() {
  return {
    job_title: "",
    company: "",
    location: "",
    start_date: "",
    end_date: "",
    description: "",
  };
}

function createProject() {
  return {
    name: "",
    technologies: "",
    description: "",
    project_url: "",
  };
}

function createCertification() {
  return {
    name: "",
    issuer: "",
    issue_year: "",
    credential_url: "",
  };
}

function normalizeSkills(value) {
  if (Array.isArray(value)) {
    return value
      .map((skill) =>
        typeof skill === "string" ? skill.trim() : skill?.name?.trim() || ""
      )
      .filter(Boolean)
      .join(", ");
  }

  return typeof value === "string" ? value : "";
}

function normalizeProfile(profile) {
  return {
    ...INITIAL_FORM,
    ...profile,
    phone: profile?.phone || "",
    city: profile?.city || "",
    state: profile?.state || "",
    headline: profile?.headline || "",
    summary: profile?.summary || "",
    skills: normalizeSkills(profile?.skills),
    experience_years: profile?.experience_years?.toString() ?? "0",
    education: profile?.education || "",
    experience: Array.isArray(profile?.experience) ? profile.experience : [],
    projects: Array.isArray(profile?.projects) ? profile.projects : [],
    certifications: Array.isArray(profile?.certifications)
      ? profile.certifications
      : [],
    linkedin_url: profile?.linkedin_url || "",
    github_url: profile?.github_url || "",
    portfolio_url: profile?.portfolio_url || "",
  };
}

function getInitials(name) {
  return String(name || "Job Seeker")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "JS";
}

function getDisplayValue(value, fallback = "Not added yet") {
  return value?.toString().trim() || fallback;
}

function getSafeUrl(value) {
  if (!value) return "";

  const url = value.trim();
  if (!url) return "";

  try {
    const parsed = new URL(
      /^https?:\/\//i.test(url) ? url : `https://${url}`
    );

    if (!["http:", "https:"].includes(parsed.protocol)) return "";

    return parsed.href;
  } catch {
    return "";
  }
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
}

function updateListItem(setFormData, listName, index, field, value) {
  setFormData((previous) => ({
    ...previous,
    [listName]: previous[listName].map((item, itemIndex) =>
      itemIndex === index ? { ...item, [field]: value } : item
    ),
  }));
}

function addListItem(setFormData, listName, item) {
  setFormData((previous) => ({
    ...previous,
    [listName]: [...previous[listName], item],
  }));
}

function removeListItem(setFormData, listName, index) {
  setFormData((previous) => ({
    ...previous,
    [listName]: previous[listName].filter((_, itemIndex) => itemIndex !== index),
  }));
}

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  wide = false,
  min,
  max,
  step,
  hint,
}) {
  return (
    <div className={`profile-field ${wide ? "profile-full-width" : ""}`}>
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
      />
      {hint && <span className="profile-field-hint">{hint}</span>}
    </div>
  );
}

function RepeatField({
  label,
  value,
  onChange,
  placeholder,
  wide = false,
  multiline = false,
}) {
  const id = `repeat-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <div className={`profile-field ${wide ? "profile-full-width" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          rows={4}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />
      ) : (
        <input
          id={id}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />
      )}
    </div>
  );
}

function SectionHeading({ number, title, description }) {
  return (
    <div className="profile-section-heading">
      <span className="profile-section-number">{number}</span>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}

function RepeatCard({ title, index, onRemove, children }) {
  return (
    <div className="profile-repeat-card">
      <div className="profile-repeat-heading">
        <div className="profile-repeat-title">
          <span className="profile-repeat-index">
            {String(index + 1).padStart(2, "0")}
          </span>
          <strong>{title} {index + 1}</strong>
        </div>

        <button
          type="button"
          className="profile-remove-button"
          onClick={onRemove}
          aria-label={`Remove ${title.toLowerCase()} ${index + 1}`}
        >
          <Icon name="trash" size={15} />
          Remove
        </button>
      </div>

      {children}
    </div>
  );
}

function SectionCard({ number, title, description, children }) {
  return (
    <section className="profile-section">
      <SectionHeading number={number} title={title} description={description} />
      {children}
    </section>
  );
}

function ViewSection({ icon, title, children, empty = false }) {
  return (
    <section className="profile-view-section">
      <div className="profile-view-section-heading">
        <span className="profile-view-section-icon">
          <Icon name={icon} size={19} />
        </span>
        <h2>{title}</h2>
      </div>
      <div className={empty ? "profile-view-empty" : "profile-view-section-body"}>
        {children}
      </div>
    </section>
  );
}

export default function Profile() {
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [savedFormData, setSavedFormData] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [profileExists, setProfileExists] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const displayName =
    user?.full_name ||
    user?.fullName ||
    user?.name ||
    user?.email ||
    "Job Seeker";

  const skills = useMemo(
    () =>
      formData.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean),
    [formData.skills]
  );

  const completedSections = [
    Boolean(formData.phone || formData.city || formData.state),
    Boolean(formData.headline || formData.summary || formData.skills),
    Boolean(formData.education),
    formData.experience.length > 0 || Number(formData.experience_years) > 0,
    formData.projects.length > 0,
    formData.certifications.length > 0,
    Boolean(
      formData.linkedin_url ||
      formData.github_url ||
      formData.portfolio_url
    ),
  ].filter(Boolean).length;

  const completionPercentage = Math.round(
    (completedSections / SECTION_ITEMS.length) * 100
  );

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const response = await apiRequest("/profiles/me", { token });

        if (response?.success === false) {
          throw new Error(response?.message || "Unable to retrieve your profile.");
        }

        const responseData = response?.data ?? response;
        const profile = responseData?.profile ?? responseData;

        if (!active) return;

        if (profile && typeof profile === "object" && !Array.isArray(profile)) {
          const normalized = normalizeProfile(profile);
          setProfileExists(true);
          setFormData(normalized);
          setSavedFormData(normalized);
        } else {
          setProfileExists(false);
          setFormData(INITIAL_FORM);
          setSavedFormData(INITIAL_FORM);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to load your profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (token) {
      loadProfile();
    } else {
      setError("Please log in to access your profile.");
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [token]);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  function handleEdit() {
    setFormData({ ...savedFormData });
    setError("");
    setSuccess("");
    setIsEditing(true);
  }

  function handleCancel() {
    setFormData({ ...savedFormData });
    setError("");
    setSuccess("");
    setIsEditing(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const experienceYears = Number(formData.experience_years);

    if (
      !Number.isFinite(experienceYears) ||
      experienceYears < 0 ||
      experienceYears > 100
    ) {
      setError("Enter a valid experience value between 0 and 100.");
      return;
    }

    const normalizedSkills = [
      ...new Set(
        formData.skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean)
      ),
    ];

    const payload = {
      phone: formData.phone.trim() || null,
      city: formData.city.trim() || null,
      state: formData.state.trim() || null,
      headline: formData.headline.trim() || null,
      summary: formData.summary.trim() || null,
      skills: normalizedSkills,
      experience_years: experienceYears,
      education: formData.education.trim() || null,
      experience: formData.experience,
      projects: formData.projects,
      certifications: formData.certifications,
      linkedin_url: formData.linkedin_url.trim() || null,
      github_url: formData.github_url.trim() || null,
      portfolio_url: formData.portfolio_url.trim() || null,
    };

    setSaving(true);

    try {
      const response = await apiRequest("/profiles/me", {
        method: "PUT",
        token,
        body: payload,
      });

      if (response?.success === false) {
        throw new Error(response?.message || "Profile update failed.");
      }

      const normalized = normalizeProfile({
        ...formData,
        ...payload,
      });

      setFormData(normalized);
      setSavedFormData(normalized);
      setProfileExists(true);
      setIsEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(err?.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    if (logout) logout();
    navigate("/login");
  }

  const locationText = [formData.city, formData.state]
    .filter(Boolean)
    .join(", ");

  const contactItems = [
    {
      icon: "mail",
      label: "Email",
      value: user?.email || "",
    },
    {
      icon: "phone",
      label: "Phone",
      value: formData.phone,
    },
    {
      icon: "pin",
      label: "Location",
      value: locationText,
    },
  ].filter((item) => item.value);

  const professionalLinks = [
    { label: "LinkedIn", value: formData.linkedin_url },
    { label: "GitHub", value: formData.github_url },
    { label: "Portfolio", value: formData.portfolio_url },
  ].filter((item) => item.value);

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
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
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

      <main className="jobseeker-main">
        <header className="jobseeker-topbar">
          <div className="topbar-title">
            <span className="topbar-label">CAREER HUB</span>
            <h2>My Professional Profile</h2>
          </div>

          <div className="dashboard-user">
            <div className="user-avatar">{getInitials(displayName)}</div>
            <div className="user-details">
              <strong>{displayName}</strong>
              <span>{formData.headline || "Job Seeker"}</span>
            </div>
          </div>
        </header>

        <div className="jobseeker-content profile-dashboard-content">
          {loading ? (
            <div className="profile-loading-card">
              <div className="profile-spinner" />
              <strong>Loading your profile</strong>
              <span>Getting your professional information ready...</span>
            </div>
          ) : (
            <>
              <section className="profile-hero profile-hero-view">
                <div className="profile-hero-copy">
                  <span className="profile-eyebrow">YOUR CAREER, YOUR STORY</span>
                  <div className="profile-identity">
                    <div className="profile-large-avatar">
                      {getInitials(displayName)}
                    </div>
                    <div className="profile-identity-text">
                      <h1>{displayName}</h1>
                      <p>
                        {formData.headline || "Add a professional headline to introduce yourself."}
                      </p>
                      {locationText && (
                        <span className="profile-hero-location">
                          <Icon name="pin" size={15} />
                          {locationText}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="profile-hero-actions">
                    {!isEditing ? (
                      <button
                        type="button"
                        className="profile-edit-button"
                        onClick={handleEdit}
                      >
                        <Icon name="edit" size={17} />
                        Edit Profile
                      </button>
                    ) : (
                      <span className="profile-editing-label">
                        <span className="profile-editing-dot" />
                        Editing your profile
                      </span>
                    )}

                    <span className="profile-hero-note">
                      <Icon name="check" /> Your information stays editable
                    </span>
                  </div>
                </div>

                <div className="profile-completion-card">
                  <div className="profile-completion-top">
                    <span>PROFILE COMPLETION</span>
                    <strong>{completionPercentage}%</strong>
                  </div>

                  <div className="profile-completion-track">
                    <div
                      className="profile-completion-fill"
                      style={{ width: `${completionPercentage}%` }}
                    />
                  </div>

                  <p>
                    {completedSections} of {SECTION_ITEMS.length} sections have information.
                  </p>

                  <div className="profile-completion-status">
                    <span className={`profile-status-dot ${profileExists ? "is-saved" : ""}`} />
                    {profileExists ? "Profile saved" : "New profile"}
                  </div>
                </div>
              </section>

              {error && (
                <div className="profile-alert profile-alert-error" role="alert">
                  <strong>Something needs your attention</strong>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="profile-alert profile-alert-success" role="status">
                  <Icon name="check" />
                  <span>{success}</span>
                </div>
              )}

              {isEditing ? (
                <>
                  <div className="profile-content-heading">
                    <div>
                      <span className="profile-eyebrow">EDIT YOUR DETAILS</span>
                      <h2>Update professional information</h2>
                      <p>Make your changes below and save when you're ready.</p>
                    </div>
                    <span className="profile-required-note">Your existing details are pre-filled</span>
                  </div>

                  <form id="profile-form" onSubmit={handleSubmit} className="profile-form">
                    <SectionCard
                      number="01"
                      title="Personal information"
                      description="Your contact details and current location."
                    >
                      <div className="profile-grid">
                        <Field label="Phone number" name="phone" value={formData.phone} onChange={handleChange} placeholder="e.g. +91 98765 43210" />
                        <Field label="City" name="city" value={formData.city} onChange={handleChange} placeholder="Your city" />
                        <Field label="State" name="state" value={formData.state} onChange={handleChange} placeholder="Your state" />
                      </div>
                    </SectionCard>

                    <SectionCard
                      number="02"
                      title="Professional summary"
                      description="Introduce your strengths, experience and career direction."
                    >
                      <div className="profile-grid">
                        <Field
                          wide
                          label="Professional headline"
                          name="headline"
                          value={formData.headline}
                          onChange={handleChange}
                          placeholder="e.g. Computer Science Student | Java Developer"
                        />

                        <div className="profile-field profile-full-width">
                          <label htmlFor="summary">Career summary</label>
                          <textarea
                            id="summary"
                            name="summary"
                            rows={5}
                            maxLength={3000}
                            placeholder="Write a concise summary of your background, strongest skills, achievements and career goals..."
                            value={formData.summary}
                            onChange={handleChange}
                          />
                          <div className="profile-field-bottom">
                            <span>Keep it clear, specific and focused on your strengths.</span>
                            <span>{formData.summary.length}/3000</span>
                          </div>
                        </div>

                        <Field
                          label="Years of experience"
                          name="experience_years"
                          type="number"
                          value={formData.experience_years}
                          onChange={handleChange}
                          min="0"
                          max="100"
                          step="0.5"
                          hint="Enter 0 if you are a fresher."
                        />

                        <div className="profile-field profile-full-width">
                          <label htmlFor="skills">Skills</label>
                          <textarea
                            id="skills"
                            name="skills"
                            rows={3}
                            placeholder="Java, Python, React, SQL, AWS"
                            value={formData.skills}
                            onChange={handleChange}
                          />
                          <span className="profile-field-hint">
                            Separate skills with commas. Add only skills you can confidently discuss.
                          </span>
                        </div>
                      </div>
                    </SectionCard>

                    <SectionCard
                      number="03"
                      title="Education"
                      description="List your qualifications, institutions and academic results."
                    >
                      <div className="profile-field">
                        <label htmlFor="education">Education details</label>
                        <textarea
                          id="education"
                          name="education"
                          rows={6}
                          placeholder={"B.Tech CSE | University | 2024-2028 | CGPA: 9.35\nIntermediate | College name | Year | Percentage"}
                          value={formData.education}
                          onChange={handleChange}
                        />
                        <span className="profile-field-hint">
                          Add one qualification per line. Include course, institution, year and CGPA or percentage.
                        </span>
                      </div>
                    </SectionCard>

                    <SectionCard
                      number="04"
                      title="Work experience & internships"
                      description="Include internships, employment and relevant practical experience."
                    >
                      {formData.experience.map((item, index) => (
                        <RepeatCard
                          key={index}
                          title="Experience"
                          index={index}
                          onRemove={() => removeListItem(setFormData, "experience", index)}
                        >
                          <div className="profile-grid">
                            <RepeatField label="Job title / role" value={item.job_title} onChange={(value) => updateListItem(setFormData, "experience", index, "job_title", value)} placeholder="Software Developer Intern" />
                            <RepeatField label="Company / organization" value={item.company} onChange={(value) => updateListItem(setFormData, "experience", index, "company", value)} placeholder="Company name" />
                            <RepeatField label="Location" value={item.location} onChange={(value) => updateListItem(setFormData, "experience", index, "location", value)} placeholder="City or Remote" />
                            <RepeatField label="Start date" value={item.start_date} onChange={(value) => updateListItem(setFormData, "experience", index, "start_date", value)} placeholder="MM/YYYY" />
                            <RepeatField label="End date" value={item.end_date} onChange={(value) => updateListItem(setFormData, "experience", index, "end_date", value)} placeholder="MM/YYYY or Present" />
                            <RepeatField wide multiline label="Responsibilities & achievements" value={item.description} onChange={(value) => updateListItem(setFormData, "experience", index, "description", value)} placeholder="Describe what you worked on, your contribution and measurable results." />
                          </div>
                        </RepeatCard>
                      ))}

                      <button type="button" className="profile-add-button" onClick={() => addListItem(setFormData, "experience", createExperience())}>
                        <Icon name="plus" size={16} /> Add experience
                      </button>
                    </SectionCard>

                    <SectionCard
                      number="05"
                      title="Projects"
                      description="Showcase academic, personal and professional work."
                    >
                      {formData.projects.map((item, index) => (
                        <RepeatCard
                          key={index}
                          title="Project"
                          index={index}
                          onRemove={() => removeListItem(setFormData, "projects", index)}
                        >
                          <div className="profile-grid">
                            <RepeatField label="Project name" value={item.name} onChange={(value) => updateListItem(setFormData, "projects", index, "name", value)} placeholder="Project title" />
                            <RepeatField label="Technologies used" value={item.technologies} onChange={(value) => updateListItem(setFormData, "projects", index, "technologies", value)} placeholder="React, Node.js, PostgreSQL" />
                            <RepeatField wide multiline label="Project description" value={item.description} onChange={(value) => updateListItem(setFormData, "projects", index, "description", value)} placeholder="Explain the problem, your solution, your contribution and the result." />
                            <RepeatField wide label="Project URL" value={item.project_url} onChange={(value) => updateListItem(setFormData, "projects", index, "project_url", value)} placeholder="https://github.com/username/project" />
                          </div>
                        </RepeatCard>
                      ))}

                      <button type="button" className="profile-add-button" onClick={() => addListItem(setFormData, "projects", createProject())}>
                        <Icon name="plus" size={16} /> Add project
                      </button>
                    </SectionCard>

                    <SectionCard
                      number="06"
                      title="Certifications"
                      description="Add certifications, courses and professional credentials."
                    >
                      {formData.certifications.map((item, index) => (
                        <RepeatCard
                          key={index}
                          title="Certification"
                          index={index}
                          onRemove={() => removeListItem(setFormData, "certifications", index)}
                        >
                          <div className="profile-grid">
                            <RepeatField label="Certification name" value={item.name} onChange={(value) => updateListItem(setFormData, "certifications", index, "name", value)} placeholder="Certification title" />
                            <RepeatField label="Issuing organization" value={item.issuer} onChange={(value) => updateListItem(setFormData, "certifications", index, "issuer", value)} placeholder="AWS, NVIDIA, etc." />
                            <RepeatField label="Issue year" value={item.issue_year} onChange={(value) => updateListItem(setFormData, "certifications", index, "issue_year", value)} placeholder="2026" />
                            <RepeatField label="Credential URL" value={item.credential_url} onChange={(value) => updateListItem(setFormData, "certifications", index, "credential_url", value)} placeholder="https://..." />
                          </div>
                        </RepeatCard>
                      ))}

                      <button type="button" className="profile-add-button" onClick={() => addListItem(setFormData, "certifications", createCertification())}>
                        <Icon name="plus" size={16} /> Add certification
                      </button>
                    </SectionCard>

                    <SectionCard
                      number="07"
                      title="Professional links"
                      description="Help recruiters discover your work and professional presence."
                    >
                      <div className="profile-grid">
                        <Field label="LinkedIn URL" name="linkedin_url" value={formData.linkedin_url} onChange={handleChange} placeholder="https://linkedin.com/in/your-profile" />
                        <Field label="GitHub URL" name="github_url" value={formData.github_url} onChange={handleChange} placeholder="https://github.com/your-username" />
                        <Field wide label="Portfolio URL" name="portfolio_url" value={formData.portfolio_url} onChange={handleChange} placeholder="https://your-portfolio.com" />
                      </div>
                    </SectionCard>

                    <div className="profile-submit-panel">
                      <div className="profile-submit-copy">
                        <strong>Save your profile changes</strong>
                        <p>Your updated information will be used by the resume generator and job-matching tools.</p>
                      </div>

                      <div className="profile-submit-actions">
                        <button
                          type="button"
                          className="profile-cancel-button"
                          onClick={handleCancel}
                          disabled={saving}
                        >
                          <Icon name="close" size={16} /> Cancel
                        </button>

                        <button
                          type="submit"
                          className="profile-save-button"
                          disabled={saving}
                        >
                          {saving ? "Saving changes..." : "Save Changes"}
                        </button>
                      </div>
                    </div>
                  </form>
                </>
              ) : (
                <>
                  <div className="profile-view-toolbar">
                    <div>
                      <span className="profile-eyebrow">PROFILE OVERVIEW</span>
                      <h2>Your professional information</h2>
                      <p>Review the details recruiters can use to understand your background.</p>
                    </div>

                    <button
                      type="button"
                      className="profile-edit-button profile-edit-button-light"
                      onClick={handleEdit}
                    >
                      <Icon name="edit" size={16} />
                      Edit Profile
                    </button>
                  </div>

                  <div className="profile-contact-grid">
                    {contactItems.length ? (
                      contactItems.map((item) => (
                        <div className="profile-contact-card" key={item.label}>
                          <span className="profile-contact-icon">
                            <Icon name={item.icon} size={18} />
                          </span>
                          <div>
                            <span>{item.label}</span>
                            <strong>{item.value}</strong>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="profile-empty-inline">
                        Add your contact information to help employers reach you.
                      </div>
                    )}
                  </div>

                  <ViewSection icon="user" title="Professional summary">
                    <p className="profile-summary-text">
                      {getDisplayValue(formData.summary, "Your professional summary has not been added yet.")}
                    </p>

                    {formData.experience_years !== "" && (
                      <div className="profile-experience-highlight">
                        <strong>{formData.experience_years}</strong>
                        <span>Years of experience</span>
                      </div>
                    )}
                  </ViewSection>

                  <ViewSection icon="briefcaseSmall" title="Skills">
                    {skills.length ? (
                      <div className="profile-skill-list">
                        {skills.map((skill, index) => (
                          <span className="profile-skill-chip" key={`${skill}-${index}`}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="profile-view-empty">No skills added yet. Add your skills to make your profile more discoverable.</p>
                    )}
                  </ViewSection>

                  <ViewSection icon="graduation" title="Education">
                    <p className="profile-preserve-lines">
                      {getDisplayValue(formData.education, "Your education details have not been added yet.")}
                    </p>
                  </ViewSection>

                  <ViewSection icon="briefcase" title="Work experience">
                    {formData.experience.length ? (
                      <div className="profile-timeline">
                        {formData.experience.map((item, index) => (
                          <div className="profile-timeline-item" key={index}>
                            <span className="profile-timeline-dot" />
                            <div className="profile-timeline-content">
                              <h3>{item.job_title || "Position"}</h3>
                              <strong>{item.company || "Organization not specified"}</strong>
                              {(item.location || item.start_date || item.end_date) && (
                                <span className="profile-entry-meta">
                                  {[item.location, formatDate(item.start_date), item.end_date ? formatDate(item.end_date) : item.start_date ? "Present" : ""].filter(Boolean).join(" · ")}
                                </span>
                              )}
                              {item.description && <p>{item.description}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="profile-view-empty">No work experience or internships added yet.</p>
                    )}
                  </ViewSection>

                  <ViewSection icon="folder" title="Projects">
                    {formData.projects.length ? (
                      <div className="profile-view-entry-grid">
                        {formData.projects.map((item, index) => (
                          <article className="profile-view-entry-card" key={index}>
                            <h3>{item.name || "Project"}</h3>
                            {item.technologies && <span className="profile-entry-meta">Technologies: {item.technologies}</span>}
                            {item.description && <p>{item.description}</p>}
                            {getSafeUrl(item.project_url) && (
                              <a href={getSafeUrl(item.project_url)} target="_blank" rel="noopener noreferrer">
                                View project <Icon name="arrow" size={14} />
                              </a>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="profile-view-empty">No projects added yet.</p>
                    )}
                  </ViewSection>

                  <ViewSection icon="award" title="Certifications">
                    {formData.certifications.length ? (
                      <div className="profile-view-entry-grid">
                        {formData.certifications.map((item, index) => (
                          <article className="profile-view-entry-card" key={index}>
                            <h3>{item.name || "Certification"}</h3>
                            <span className="profile-entry-meta">
                              {[item.issuer, item.issue_year].filter(Boolean).join(" · ") || "Issuer not specified"}
                            </span>
                            {getSafeUrl(item.credential_url) && (
                              <a href={getSafeUrl(item.credential_url)} target="_blank" rel="noopener noreferrer">
                                View credential <Icon name="arrow" size={14} />
                              </a>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="profile-view-empty">No certifications added yet.</p>
                    )}
                  </ViewSection>

                  <ViewSection icon="link" title="Professional links">
                    {professionalLinks.length ? (
                      <div className="profile-links-list">
                        {professionalLinks.map((item) => {
                          const safeUrl = getSafeUrl(item.value);

                          return safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              key={item.label}
                              className="profile-external-link"
                            >
                              <span>{item.label}</span>
                              <strong>{item.value}</strong>
                              <Icon name="arrow" size={16} />
                            </a>
                          ) : (
                            <div className="profile-external-link" key={item.label}>
                              <span>{item.label}</span>
                              <strong>{item.value}</strong>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="profile-view-empty">Add your LinkedIn, GitHub or portfolio links.</p>
                    )}
                  </ViewSection>

                  <div className="profile-bottom-action">
                    <div>
                      <strong>Want to update something?</strong>
                      <p>Your profile can be edited whenever your experience or skills change.</p>
                    </div>
                    <button type="button" className="profile-edit-button" onClick={handleEdit}>
                      <Icon name="edit" size={16} /> Edit Profile
                    </button>
                  </div>

                  <div className="profile-resume-prompt">
                    <div className="profile-resume-prompt-icon">
                      <Icon name="file-text" size={23} />
                    </div>
                    <div>
                      <strong>Ready to build your resume?</strong>
                      <p>Use your saved profile information to generate an ATS-friendly resume.</p>
                    </div>
                    <Link to="/resume-generator" className="profile-resume-link">
                      Resume Generator <Icon name="arrow" size={15} />
                    </Link>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        <footer className="jobseeker-footer">
          <span>© {new Date().getFullYear()} UDAAN Careers</span>
          <span>Building opportunities for everyone.</span>
        </footer>
      </main>
    </div>
  );
}
