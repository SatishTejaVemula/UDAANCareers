
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";
import "./AdminDashboard.css";

const TABS = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "users", label: "Users", icon: "♙" },
  { id: "companies", label: "Companies", icon: "▤" },
  { id: "jobs", label: "Jobs", icon: "▣" },
  { id: "audit", label: "Activity Logs", icon: "◷" },
];

function unwrap(response) {
  let result = response?.data ?? response;

  if (result?.data) {
    result = result.data;
  }

  return result;
}

function getRows(data, keys) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusPill({ value }) {
  const status = String(value ?? "unknown").toLowerCase();

  return (
    <span className={`admin-status status-${status.replaceAll("_", "-")}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOverview = useCallback(async () => {
    const response = await apiRequest("/admin/dashboard");
    if (!response?.success) {
      throw new Error(response?.message || "Could not load dashboard.");
    }

    const data = unwrap(response);
    setStats(data?.stats ?? data?.dashboard ?? data ?? {});
  }, []);

  const loadUsers = useCallback(async () => {
    const response = await apiRequest("/admin/users?limit=100&page=1");
    if (!response?.success) {
      throw new Error(response?.message || "Could not load users.");
    }

    const data = unwrap(response);
    setUsers(getRows(data, ["users", "items", "results"]));
  }, []);

  const loadCompanies = useCallback(async () => {
    const response = await apiRequest("/admin/companies?limit=100&page=1");
    if (!response?.success) {
      throw new Error(response?.message || "Could not load companies.");
    }

    const data = unwrap(response);
    setCompanies(getRows(data, ["companies", "items", "results"]));
  }, []);

  const loadJobs = useCallback(async () => {
    const response = await apiRequest("/admin/jobs?limit=100&page=1");
    if (!response?.success) {
      throw new Error(response?.message || "Could not load jobs.");
    }

    const data = unwrap(response);
    setJobs(getRows(data, ["jobs", "items", "results"]));
  }, []);

  const loadAuditLogs = useCallback(async () => {
    const response = await apiRequest("/admin/audit-logs?limit=100&page=1");
    if (!response?.success) {
      throw new Error(response?.message || "Could not load activity logs.");
    }

    const data = unwrap(response);
    setAuditLogs(getRows(data, ["logs", "auditLogs", "items", "results"]));
  }, []);

  const loadTab = useCallback(async (tab = activeTab) => {
    setLoading(true);
    setError("");

    try {
      if (tab === "overview") {
        await loadOverview();
      } else if (tab === "users") {
        await loadUsers();
      } else if (tab === "companies") {
        await loadCompanies();
      } else if (tab === "jobs") {
        await loadJobs();
      } else if (tab === "audit") {
        await loadAuditLogs();
      }
    } catch (err) {
      setError(err.message || "Unable to load Admin data.");
    } finally {
      setLoading(false);
    }
  }, [
    activeTab,
    loadOverview,
    loadUsers,
    loadCompanies,
    loadJobs,
    loadAuditLogs,
  ]);

  useEffect(() => {
    loadTab(activeTab);
  }, [activeTab, loadTab]);

  function changeTab(tab) {
    setSearch("");
    setNotice("");
    setActiveTab(tab);
  }

  async function updateUserStatus(targetUser) {
    const currentlyActive = Boolean(targetUser.is_active);

    if (
      !window.confirm(
        `${currentlyActive ? "Suspend" : "Activate"} ${targetUser.full_name || targetUser.email}?`
      )
    ) {
      return;
    }

    try {
      setError("");
      setNotice("");

      const response = await apiRequest(
        `/admin/users/${targetUser.id}/status`,
        {
          method: "PATCH",
          body: { is_active: !currentlyActive },
        }
      );

      if (!response?.success) {
        throw new Error(response?.message || "Unable to update user.");
      }

      setNotice("User account status updated.");
      await loadUsers();
    } catch (err) {
      setError(err.message || "Unable to update user status.");
    }
  }

  
async function reviewCompany(company, status) {
  let reason = "";

  if (status === "rejected") {
    reason = window.prompt(
      "Enter the reason for rejecting this company:"
    );

    if (!reason?.trim()) {
      setError("A rejection reason is required.");
      return;
    }
  } else if (
    !window.confirm(`Approve ${company.name || "this company"}?`)
  ) {
    return;
  }

  try {
    setError("");
    setNotice("");

    const response = await apiRequest(
      `/admin/companies/${company.id}/verification`,
      {
        method: "PATCH",
        body: {
          verification_status: status,
          reason: reason.trim(),
        },
      }
    );

    if (!response?.success) {
      throw new Error(
        response?.message || "Unable to review company."
      );
    }

    setNotice(
      response.message || `Company ${status} successfully.`
    );

    await loadCompanies();
  } catch (err) {
    setError(err.message || "Unable to review company.");
  }
}


  async function updateJobStatus(job, status) {
    if (
      !window.confirm(
        `Change "${job.title}" status to ${status.replaceAll("_", " ")}?`
      )
    ) {
      return;
    }

    try {
      setError("");
      setNotice("");

      const response = await apiRequest(
        `/admin/jobs/${job.id}/status`,
        {
          method: "PATCH",
          body: { status },
        }
      );

      if (!response?.success) {
        throw new Error(response?.message || "Unable to update job.");
      }

      setNotice("Job status updated.");
      await loadJobs();
    } catch (err) {
      setError(err.message || "Unable to update job status.");
    }
  }

  function getStat(...values) {
    for (const value of values) {
      if (value !== undefined && value !== null) return value;
    }

    return 0;
  }

  const filteredUsers = users.filter((item) => {
    const text = [
      item.full_name,
      item.email,
      item.role,
      item.id,
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase());
  });

  const filteredCompanies = companies.filter((item) => {
    const text = [
      item.name,
      item.industry,
      item.city,
      item.state,
      item.owner_name,
      item.owner_email,
      item.verification_status,
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase());
  });

  const filteredJobs = jobs.filter((item) => {
    const text = [
      item.title,
      item.company_name,
      item.status,
      item.location,
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase());
  });

  const filteredLogs = auditLogs.filter((item) => {
    const text = [
      item.action,
      item.entity_type,
      item.entity_id,
      item.admin_name,
      item.admin_email,
      item.description,
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase());
  });

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-mark">U</span>
          <div>
            <strong>UDAAN</strong>
            <small>ADMIN CONSOLE</small>
          </div>
        </div>

        <div className="admin-sidebar-label">MANAGEMENT</div>

        <nav className="admin-navigation">
          {TABS.map((tab) => (
            <button
              type="button"
              key={tab.id}
              className={activeTab === tab.id ? "active" : ""}
              onClick={() => changeTab(tab.id)}
            >
              <span className="admin-nav-icon">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-user-mini">
            <div className="admin-avatar">
              {(user?.full_name || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user?.full_name || "Administrator"}</strong>
              <small>Administrator</small>
            </div>
          </div>

          <button
            className="admin-logout"
            type="button"
            onClick={logout}
          >
            ↪ Log out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-breadcrumb">UDAAN / ADMINISTRATION</p>
            <h1>
              {TABS.find((tab) => tab.id === activeTab)?.label}
            </h1>
          </div>

          <div className="admin-topbar-right">
            <span className="admin-role-label">ADMINISTRATOR</span>
            <button
              type="button"
              className="admin-refresh"
              onClick={() => loadTab(activeTab)}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>
        </header>

        <section className="admin-content">
          {error && (
            <div className="admin-alert admin-alert-error" role="alert">
              {error}
            </div>
          )}

          {notice && (
            <div className="admin-alert admin-alert-success" role="status">
              {notice}
            </div>
          )}

          {loading && (
            <div className="admin-loading">Loading administration data...</div>
          )}

          {!loading && activeTab === "overview" && (
            <>
              <div className="admin-welcome">
                <div>
                  <span>CONTROL CENTER</span>
                  <h2>Welcome, {user?.full_name || "Administrator"}</h2>
                  <p>
                    Monitor platform activity and manage UDAAN Careers.
                  </p>
                </div>
                <div className="admin-welcome-icon">⌘</div>
              </div>

              <div className="admin-stat-grid">
                <StatCard
                  label="Total Users"
                  value={getStat(stats.totalUsers, stats.total_users, stats.users?.total)}
                  icon="♙"
                />
                <StatCard
                  label="Employers"
                  value={getStat(stats.totalEmployers, stats.total_employers, stats.employers?.total)}
                  icon="▤"
                />
                <StatCard
                  label="Job Seekers"
                  value={getStat(stats.totalJobSeekers, stats.total_job_seekers, stats.jobSeekers?.total, stats.job_seekers?.total)}
                  icon="♧"
                />
                <StatCard
                  label="Companies"
                  value={getStat(stats.totalCompanies, stats.total_companies, stats.companies?.total)}
                  icon="▦"
                />
                <StatCard
                  label="Published Jobs"
                  value={getStat(stats.publishedJobs, stats.published_jobs, stats.jobs?.published)}
                  icon="▣"
                />
                <StatCard
                  label="Applications"
                  value={getStat(stats.totalApplications, stats.total_applications, stats.applications?.total)}
                  icon="✉"
                />
              </div>

              <div className="admin-overview-grid">
                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h3>Company verification</h3>
                      <p>Employer companies awaiting review</p>
                    </div>
                    <button onClick={() => changeTab("companies")}>
                      Review companies →
                    </button>
                  </div>
                  <div className="admin-panel-number">
                    {getStat(
                      stats.pendingCompanies,
                      stats.pending_companies,
                      stats.companies?.pending
                    )}
                  </div>
                  <span className="admin-muted">Pending approvals</span>
                </section>

                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h3>Account status</h3>
                      <p>Accounts currently suspended</p>
                    </div>
                    <button onClick={() => changeTab("users")}>
                      Manage users →
                    </button>
                  </div>
                  <div className="admin-panel-number">
                    {getStat(
                      stats.suspendedUsers,
                      stats.suspended_users,
                      stats.users?.suspended
                    )}
                  </div>
                  <span className="admin-muted">Suspended accounts</span>
                </section>
              </div>
            </>
          )}

          {!loading && activeTab !== "overview" && (
            <>
              <div className="admin-list-heading">
                <div>
                  <h2>
                    {activeTab === "users" && "Platform users"}
                    {activeTab === "companies" && "Company verification"}
                    {activeTab === "jobs" && "All job postings"}
                    {activeTab === "audit" && "Administrator activity"}
                  </h2>
                  <p>
                    {activeTab === "users" && "Search and manage registered accounts."}
                    {activeTab === "companies" && "Review employer company information and verification requests."}
                    {activeTab === "jobs" && "Review and manage job posting statuses."}
                    {activeTab === "audit" && "Track administrative actions performed on the platform."}
                  </p>
                </div>

                <input
                  className="admin-search"
                  type="search"
                  placeholder="Search..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              {activeTab === "users" && (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Role</th>
                        <th>Email verified</th>
                        <th>Account status</th>
                        <th>Joined</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.full_name || "Unnamed user"}</strong>
                            <small>{item.email}</small>
                          </td>
                          <td><StatusPill value={item.role} /></td>
                          <td>{item.is_email_verified ? "Yes" : "No"}</td>
                          <td>
                            <StatusPill value={item.is_active ? "active" : "suspended"} />
                          </td>
                          <td>{formatDate(item.created_at)}</td>
                          <td>
                            <button
                              className={`admin-action ${item.is_active ? "danger" : "success"}`}
                              type="button"
                              onClick={() => updateUserStatus(item)}
                              disabled={item.role === "admin" && String(item.id) === String(user?.id)}
                            >
                              {item.is_active ? "Suspend" : "Activate"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredUsers.length === 0 && <EmptyTable />}
                </div>
              )}

              {activeTab === "companies" && (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Company</th>
                        <th>Employer</th>
                        <th>Location</th>
                        <th>Verification</th>
                        <th>Submitted</th>
                        <th>Review</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCompanies.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.name}</strong>
                            <small>{item.industry || "Industry not specified"}</small>
                            {item.website && (
                              <a href={item.website} target="_blank" rel="noreferrer">
                                Website ↗
                              </a>
                            )}
                          </td>
                          <td>
                            <strong>{item.owner_name || "—"}</strong>
                            <small>{item.owner_email || "—"}</small>
                          </td>
                          <td>{[item.city, item.state].filter(Boolean).join(", ") || "—"}</td>
                          <td><StatusPill value={item.verification_status} /></td>
                          <td>{formatDate(item.created_at)}</td>
                          <td>
                            {item.verification_status === "pending" ? (
                              <div className="admin-action-group">
                                <button
                                  className="admin-action success"
                                  onClick={() => reviewCompany(item, "verified")}
                                >
                                  Approve
                                </button>
                                <button
                                  className="admin-action danger"
                                  onClick={() => reviewCompany(item, "rejected")}
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="admin-muted">Reviewed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredCompanies.length === 0 && <EmptyTable />}
                </div>
              )}

              {activeTab === "jobs" && (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Job</th>
                        <th>Company</th>
                        <th>Employer</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Manage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredJobs.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.title}</strong>
                            <small>{item.location || "Location not specified"}</small>
                          </td>
                          <td>{item.company_name || "—"}</td>
                          <td>{item.employer_name || item.employer_email || "—"}</td>
                          <td><StatusPill value={item.status} /></td>
                          <td>{formatDate(item.created_at)}</td>
                          <td>
                            <select
                              className="admin-status-select"
                              value={item.status}
                              onChange={(event) => updateJobStatus(item, event.target.value)}
                            >
                              <option value={item.status}>
                                Change status...
                              </option>
                              <option value="published">Published</option>
                              <option value="closed">Closed</option>
                              <option value="suspended">Suspended</option>
                              <option value="draft">Draft</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredJobs.length === 0 && <EmptyTable />}
                </div>
              )}

              {activeTab === "audit" && (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Administrator</th>
                        <th>Action</th>
                        <th>Entity</th>
                        <th>Details</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLogs.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.admin_name || "Administrator"}</strong>
                            <small>{item.admin_email || ""}</small>
                          </td>
                          <td><StatusPill value={item.action} /></td>
                          <td>
                            {item.entity_type || "—"}
                            {item.entity_id ? ` #${item.entity_id}` : ""}
                          </td>
                          <td>{item.description || item.reason || "—"}</td>
                          <td>{formatDate(item.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredLogs.length === 0 && <EmptyTable />}
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <article className="admin-stat-card">
      <div className="admin-stat-top">
        <span>{label}</span>
        <span className="admin-stat-icon">{icon}</span>
      </div>
      <strong>{value}</strong>
    </article>
  );
}

function EmptyTable() {
  return (
    <div className="admin-empty">
      <strong>No records found</strong>
      <p>There is no data to display for this section.</p>
    </div>
  );
}
