import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { applicationApi } from "../../api/application.api";
import { companyApi } from "../../api/company.api";
import { JobApplication, Company, ApplicationStatus, PaginationMeta } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { Badge } from "../../components/common/Badge";
import { Pagination } from "../../components/common/Pagination";
import { EmptyState } from "../../components/common/EmptyState";
import { Modal } from "../../components/common/Modal";
import { Search, Plus, ExternalLink, Trash2, Eye, Building2 } from "lucide-react";

export const ApplicationList: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Query filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);

  // New Application Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [companyId, setCompanyId] = useState("");
  const [positionTitle, setPositionTitle] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("SAVED");
  const [location, setLocation] = useState("");
  const [employmentType, setEmploymentType] = useState("FULL_TIME");
  const [salary, setSalary] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const params: Record<string, any> = { page, limit: 10 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const res = await applicationApi.getAll(params);
      setApplications(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      console.error("Failed to load applications:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await companyApi.getAll({ limit: 100 });
      setCompanies(res.data || []);
      if (res.data && res.data.length > 0) {
        setCompanyId(res.data[0].id);
      }
    } catch (err) {
      console.error("Failed to load companies:", err);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [page, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchApplications();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) {
      alert("Please select or create a company first.");
      return;
    }

    setSubmitting(true);
    try {
      await applicationApi.create({
        companyId,
        positionTitle,
        jobUrl,
        status,
        location,
        employmentType,
        salary,
      });

      setIsModalOpen(false);
      // Reset form
      setPositionTitle("");
      setJobUrl("");
      setSalary("");
      setLocation("");
      fetchApplications();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || "Failed to create application");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this application?")) return;
    try {
      await applicationApi.delete(id);
      fetchApplications();
    } catch (err) {
      alert("Failed to delete application");
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Applications</h1>
          <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
            Search, filter, and manage your tracked job applications
          </p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn btn-primary">
          <Plus size={16} /> New Application
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="glass-panel" style={{ padding: "16px", display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: 1, minWidth: "240px" }}>
          <input
            type="text"
            className="form-input"
            style={{ width: "100%", paddingLeft: "38px" }}
            placeholder="Search by position, company, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Search size={18} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-subtle)" }} />
        </div>

        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          style={{ width: "180px" }}
        >
          <option value="">All Statuses</option>
          <option value="SAVED">Saved</option>
          <option value="APPLIED">Applied</option>
          <option value="SCREENING">Screening</option>
          <option value="INTERVIEW">Interview</option>
          <option value="TECHNICAL">Technical</option>
          <option value="OFFER">Offer</option>
          <option value="REJECTED">Rejected</option>
          <option value="WITHDRAWN">Withdrawn</option>
        </select>
      </div>

      {/* Applications Table View */}
      {loading ? (
        <LoadingSpinner message="Loading application records..." />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No applications found"
          description="You haven't tracked any applications matching your filters yet."
          action={{ label: "Add Your First Application", onClick: () => setIsModalOpen(true) }}
        />
      ) : (
        <div className="glass-panel" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-color)", background: "rgba(15, 23, 42, 0.5)", color: "var(--text-muted)", fontSize: "0.82rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                <th style={{ padding: "14px 18px" }}>Position & Company</th>
                <th style={{ padding: "14px 18px" }}>Status</th>
                <th style={{ padding: "14px 18px" }}>Location</th>
                <th style={{ padding: "14px 18px" }}>Salary</th>
                <th style={{ padding: "14px 18px" }}>Applied Date</th>
                <th style={{ padding: "14px 18px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.id} style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.04)" }}>
                  <td style={{ padding: "14px 18px" }}>
                    <div>
                      <Link to={`/applications/${app.id}`} style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--text-main)" }}>
                        {app.positionTitle}
                      </Link>
                      <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                        <Building2 size={14} color="var(--primary)" />
                        <span>{app.company.name}</span>
                        {app.jobUrl && (
                          <a href={app.jobUrl} target="_blank" rel="noreferrer" style={{ color: "var(--text-subtle)", marginLeft: "4px" }}>
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "14px 18px" }}>
                    <Badge status={app.status} />
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    {app.location || "N/A"}
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "0.85rem", color: "#4ade80", fontWeight: 600 }}>
                    {app.salary || "N/A"}
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "0.85rem", color: "var(--text-subtle)" }}>
                    {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : "Not applied yet"}
                  </td>
                  <td style={{ padding: "14px 18px", textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: "8px" }}>
                      <Link to={`/applications/${app.id}`} className="btn btn-secondary" style={{ padding: "6px 10px" }}>
                        <Eye size={14} /> Details
                      </Link>
                      <button onClick={() => handleDelete(app.id)} className="btn btn-danger" style={{ padding: "6px 10px" }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: "0 18px 14px" }}>
            <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
          </div>
        </div>
      )}

      {/* New Application Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Job Application">
        <form onSubmit={handleCreateApplication}>
          <div className="form-group">
            <label htmlFor="applicationlist-company" className="form-label">Company</label>
            {companies.length === 0 ? (
              <p style={{ fontSize: "0.85rem", color: "#f87171" }}>
                No companies created yet. Please create a company first under the Companies tab.
              </p>
            ) : (
              <select id="applicationlist-company" className="form-select" value={companyId} onChange={(e) => setCompanyId(e.target.value)} required>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.location || "No location"})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="applicationlist-position-title" className="form-label">Position Title *</label>
            <input id="applicationlist-position-title"
              type="text"
              className="form-input"
              placeholder="e.g. Senior Frontend Engineer"
              value={positionTitle}
              onChange={(e) => setPositionTitle(e.target.value)}
              required
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
            <div className="form-group">
              <label htmlFor="applicationlist-initial-status" className="form-label">Initial Status</label>
              <select id="applicationlist-initial-status" className="form-select" value={status} onChange={(e) => setStatus(e.target.value as ApplicationStatus)}>
                <option value="SAVED">Saved</option>
                <option value="APPLIED">Applied</option>
                <option value="SCREENING">Screening</option>
                <option value="INTERVIEW">Interview</option>
                <option value="TECHNICAL">Technical</option>
                <option value="OFFER">Offer</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="applicationlist-employment-type" className="form-label">Employment Type</label>
              <select id="applicationlist-employment-type" className="form-select" value={employmentType} onChange={(e) => setEmploymentType(e.target.value)}>
                <option value="FULL_TIME">Full-time</option>
                <option value="PART_TIME">Part-time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="REMOTE">Remote</option>
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
            <div className="form-group">
              <label htmlFor="applicationlist-location" className="form-label">Location</label>
              <input id="applicationlist-location"
                type="text"
                className="form-input"
                placeholder="e.g. New York, NY / Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="applicationlist-salary-range" className="form-label">Salary Range</label>
              <input id="applicationlist-salary-range"
                type="text"
                className="form-input"
                placeholder="e.g. $140,000 - $160,000"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="applicationlist-job-url" className="form-label">Job URL</label>
            <input id="applicationlist-job-url"
              type="url"
              className="form-input"
              placeholder="https://company.careers/job/123"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting || companies.length === 0}>
              {submitting ? "Saving..." : "Create Application"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
