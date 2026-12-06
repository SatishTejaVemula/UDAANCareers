
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

const DASHBOARD_PATHS = {
  admin: "/admin/dashboard",
  employer: "/employer/dashboard",
  job_seeker: "/job-seeker/dashboard",
  government_editor: "/",
};

function getInitials(name, email) {
  const value = name?.trim() || email?.trim() || "User";

  return value
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function Navbar() {
  const navigate = useNavigate();

  const {
    user,
    isAuthenticated,
    fullName,
    email,
    role,
    logout,
  } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const profileMenuRef = useRef(null);

  const dashboardPath = DASHBOARD_PATHS[role] || "/";

  const displayName =
    fullName ||
    user?.fullName ||
    user?.full_name ||
    user?.name ||
    email ||
    "My Account";

  const roleLabel = (role || "user")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

  // Close the profile dropdown when clicking outside it.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Close dropdowns with Escape.
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function closeMenus() {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }

  function handleLogin() {
    closeMenus();
    navigate("/login");
  }

  function handleRegister() {
    closeMenus();
    navigate("/register");
  }

  function handleDashboard() {
    closeMenus();
    navigate(dashboardPath);
  }

  function handleProfile() {
    closeMenus();
    navigate("/profile");
  }

  function handleLogout() {
    closeMenus();
    logout();
    navigate("/", { replace: true });
  }

  return (
    <header className="navbar">
      <a
        className="brand"
        href="/"
        aria-label="UDAAN Careers home"
        onClick={closeMenus}
      >
        <span className="brand-mark">U</span>

        <span className="brand-text">
          <strong>UDAAN Careers</strong>
          <small>Explore. Apply. Grow.</small>
        </span>
      </a>

      <button
        className="mobile-menu-button"
        type="button"
        aria-label="Toggle navigation"
        aria-expanded={mobileMenuOpen}
        onClick={() => {
          setMobileMenuOpen((previous) => !previous);
          setProfileMenuOpen(false);
        }}
      >
        {mobileMenuOpen ? "✕" : "☰"}
      </button>

      <nav className={`nav-links ${mobileMenuOpen ? "open" : ""}`}>
        <a href="/#home" onClick={closeMenus}>
          Home
        </a>

        <a href="/#jobs" onClick={closeMenus}>
          Find Jobs
        </a>

        <a href="/#categories" onClick={closeMenus}>
          Categories
        </a>

        <a href="/#leadership" onClick={closeMenus}>
          Leadership
        </a>

        <a href="/#government" onClick={closeMenus}>
          Government Jobs
        </a>
      </nav>

      <div className="nav-actions">
        {!isAuthenticated ? (
          <>
            <button
              className="login-button"
              type="button"
              onClick={handleLogin}
            >
              Log In
            </button>

            <button
              className="register-button"
              type="button"
              onClick={handleRegister}
            >
              Register
            </button>
          </>
        ) : (
          <div className="profile-menu-container" ref={profileMenuRef}>
            <button
              className={`profile-menu-trigger ${
                profileMenuOpen ? "active" : ""
              }`}
              type="button"
              aria-label="Open account menu"
              aria-expanded={profileMenuOpen}
              onClick={() => {
                setProfileMenuOpen((previous) => !previous);
                setMobileMenuOpen(false);
              }}
            >
              <span className="profile-avatar">
                {getInitials(displayName, email)}
              </span>

              <span className="profile-trigger-name">
                {displayName}
              </span>

              <svg
                className={`profile-chevron ${
                  profileMenuOpen ? "rotated" : ""
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {profileMenuOpen && (
              <div className="profile-dropdown">
                <div className="profile-dropdown-header">
                  <span className="profile-dropdown-avatar">
                    {getInitials(displayName, email)}
                  </span>

                  <div className="profile-dropdown-user">
                    <strong>{displayName}</strong>
                    <span>{email || user?.email || ""}</span>
                    <small>{roleLabel}</small>
                  </div>
                </div>

                <div className="profile-dropdown-divider" />

                <button
                  type="button"
                  className="profile-dropdown-item"
                  onClick={handleDashboard}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="8" height="8" rx="1.5" />
                    <rect x="13" y="3" width="8" height="5" rx="1.5" />
                    <rect x="13" y="10" width="8" height="11" rx="1.5" />
                    <rect x="3" y="13" width="8" height="8" rx="1.5" />
                  </svg>

                  Dashboard
                </button>

                {role === "job_seeker" && (
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={handleProfile}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21a8 8 0 0 1 16 0" />
                    </svg>

                    My Profile
                  </button>
                )}

                <div className="profile-dropdown-divider" />

                <button
                  type="button"
                  className="profile-dropdown-item logout-item"
                  onClick={handleLogout}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M10 17l5-5-5-5" />
                    <path d="M15 12H3" />
                    <path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" />
                  </svg>

                  Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;
