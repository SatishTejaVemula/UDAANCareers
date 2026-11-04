
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Profile.css";

const INITIAL_FORM = {
  phone: "",
  city: "",
  state: "",
  headline: "",
  summary: "",
  skills: "",
  experience_years: "0",
  education: "",
};

export default function Profile() {
  const { token } = useAuth();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [profileExists, setProfileExists] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const response = await apiRequest("/profiles/me", {
          token,
        });

        if (!active) return;

        if (!response?.success) {
          throw new Error("Unable to retrieve your profile.");
        }

        const profile = response.data;

        if (profile) {
          setProfileExists(true);

          setFormData({
            phone: profile.phone || "",
            city: profile.city || "",
            state: profile.state || "",
            headline: profile.headline || "",
            summary: profile.summary || "",
            skills: Array.isArray(profile.skills)
              ? profile.skills.join(", ")
              : "",
            experience_years:
              profile.experience_years?.toString() ?? "0",
            education: profile.education || "",
          });
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load your profile.");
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

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const experience = Number(formData.experience_years);

    if (!Number.isFinite(experience) || experience < 0) {
      setError("Enter a valid non-negative experience value.");
      return;
    }

    const skillsArray = formData.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    const uniqueSkills = [...new Set(skillsArray)];

    const payload = {
      phone: formData.phone.trim() || null,
      city: formData.city.trim() || null,
      state: formData.state.trim() || null,
      headline: formData.headline.trim() || null,
      summary: formData.summary.trim() || null,
      skills: uniqueSkills,
      experience_years: experience,
      education: formData.education.trim() || null,
    };

    setSaving(true);

    try {
      const response = await apiRequest("/profiles/me", {
        method: "PUT",
        token,
        body: payload,
      });

      if (!response?.success) {
        throw new Error(response?.message || "Profile update failed.");
      }

      setProfileExists(true);
      setSuccess("Your profile has been saved successfully.");
    } catch (err) {
      setError(err.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="profile-page">
        <div className="profile-loading">
          Loading your profile...
        </div>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <div className="profile-container">

        <div className="profile-topbar">
          <Link to="/" className="profile-brand">
            <span className="profile-brand-mark">U</span>
            <span>UDAAN Careers</span>
          </Link>

          <Link to="/" className="profile-home-link">
            ← Back to homepage
          </Link>
        </div>

        <header className="profile-header">
          <div>
            <p className="profile-eyebrow">
              APPLICANT PROFILE
            </p>

            <h1>My Professional Profile</h1>

            <p>
              Maintain your professional information in one place.
              Your saved profile can be reused for job applications
              and AI-powered career tools.
            </p>
          </div>

          <div className="profile-status">
            <span className="profile-status-dot" />
            {profileExists ? "Profile available" : "New profile"}
          </div>
        </header>

        {error && (
          <div className="profile-alert profile-alert-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="profile-alert profile-alert-success" role="status">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="profile-form">

          <section className="profile-section">
            <div className="profile-section-heading">
              <span className="profile-section-number">01</span>
              <div>
                <h2>Personal Information</h2>
                <p>Your contact details and current location.</p>
              </div>
            </div>

            <div className="profile-grid">

              <div className="profile-field">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="Enter your phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  maxLength={30}
                />
              </div>

              <div className="profile-field">
                <label htmlFor="city">City</label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  placeholder="Enter your city"
                  value={formData.city}
                  onChange={handleChange}
                  maxLength={100}
                />
              </div>

              <div className="profile-field profile-full-width">
                <label htmlFor="state">State</label>
                <input
                  id="state"
                  name="state"
                  type="text"
                  placeholder="Enter your state"
                  value={formData.state}
                  onChange={handleChange}
                  maxLength={100}
                />
              </div>

            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <span className="profile-section-number">02</span>
              <div>
                <h2>Professional Information</h2>
                <p>Describe your professional identity and experience.</p>
              </div>
            </div>

            <div className="profile-grid">

              <div className="profile-field profile-full-width">
                <label htmlFor="headline">
                  Professional Headline
                </label>
                <input
                  id="headline"
                  name="headline"
                  type="text"
                  placeholder="Example: Computer Science Student | Java Developer"
                  value={formData.headline}
                  onChange={handleChange}
                  maxLength={200}
                />
              </div>

              <div className="profile-field profile-full-width">
                <label htmlFor="summary">Career Summary</label>
                <textarea
                  id="summary"
                  name="summary"
                  rows={5}
                  placeholder="Write a brief summary of your background, strengths and career goals..."
                  value={formData.summary}
                  onChange={handleChange}
                  maxLength={3000}
                />
                <span className="profile-character-count">
                  {formData.summary.length}/3000 characters
                </span>
              </div>

              <div className="profile-field">
                <label htmlFor="experience_years">
                  Years of Experience
                </label>
                <input
                  id="experience_years"
                  name="experience_years"
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={formData.experience_years}
                  onChange={handleChange}
                />
              </div>

              <div className="profile-field profile-full-width">
                <label htmlFor="skills">Skills</label>
                <textarea
                  id="skills"
                  name="skills"
                  rows={3}
                  placeholder="Java, Python, React, AWS, Docker, Kubernetes"
                  value={formData.skills}
                  onChange={handleChange}
                />
                <span className="profile-field-hint">
                  Separate each skill with a comma.
                </span>
              </div>

            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-heading">
              <span className="profile-section-number">03</span>
              <div>
                <h2>Educational Qualifications</h2>
                <p>
                  Enter your education history, one qualification per line.
                </p>
              </div>
            </div>

            <div className="profile-field profile-full-width">
              <label htmlFor="education">
                Education Details
              </label>

              <textarea
                id="education"
                name="education"
                rows={6}
                placeholder={`B.Tech CSE | KL University | 2024-2028
Intermediate | Sri Sarada Junior College | 91.1%
High School | Bhashyam High School | 89.6%`}
                value={formData.education}
                onChange={handleChange}
              />

              <span className="profile-field-hint">
                You can enter multiple qualifications on separate lines.
                The backend stores these details as one text field.
              </span>
            </div>
          </section>

          <div className="profile-footer">
            <p>
              Your information can be updated whenever your
              qualifications or experience change.
            </p>

            <button
              type="submit"
              className="profile-save-button"
              disabled={saving}
            >
              {saving ? "Saving Profile..." : "Save Profile"}
            </button>
          </div>

        </form>

      </div>
    </main>
  );
}
