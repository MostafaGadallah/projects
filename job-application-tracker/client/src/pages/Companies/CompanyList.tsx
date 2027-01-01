import React, { useEffect, useState } from "react";
import { companyApi } from "../../api/company.api";
import { Company } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { EmptyState } from "../../components/common/EmptyState";
import { Modal } from "../../components/common/Modal";
import { Building2, Globe, MapPin, Plus, ExternalLink, Trash2 } from "lucide-react";

export const CompanyList: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const res = await companyApi.getAll({ limit: 100 });
      setCompanies(res.data || []);
    } catch (err) {
      console.error("Failed to load companies:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await companyApi.create({
        name,
        website: website || undefined,
        industry: industry || undefined,
        location: location || undefined,
        description: description || undefined,
      });
      setIsModalOpen(false);
      setName("");
      setWebsite("");
      setIndustry("");
      setLocation("");
      setDescription("");
      fetchCompanies();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || "Failed to create company");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this company?")) return;
    try {
      await companyApi.delete(id);
      fetchCompanies();
    } catch (err) {
      alert("Failed to delete company");
    }
  };

  if (loading) return <LoadingSpinner message="Loading companies..." />;

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Companies</h1>
          <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
            Directory of companies you have applied to or are targeting
          </p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn btn-primary">
          <Plus size={16} /> Add Company
        </button>
      </div>

      {companies.length === 0 ? (
        <EmptyState
          title="No companies added"
          description="Create company records to attach job applications and recruiter contacts."
          action={{ label: "Add First Company", onClick: () => setIsModalOpen(true) }}
        />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "16px" }}>
          {companies.map((c) => (
            <div key={c.id} className="glass-panel" style={{ padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-main)" }}>{c.name}</h3>
                  <button onClick={() => handleDelete(c.id)} className="btn btn-danger" style={{ padding: "4px 8px" }}>
                    <Trash2 size={14} />
                  </button>
                </div>

                {c.industry && (
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--primary-text)", background: "var(--primary-light)", padding: "2px 8px", borderRadius: "10px", display: "inline-block", marginBottom: "12px" }}>
                    {c.industry}
                  </span>
                )}

                {c.location && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "6px" }}>
                    <MapPin size={14} /> {c.location}
                  </div>
                )}

                {c.description && <p style={{ fontSize: "0.85rem", color: "var(--text-subtle)", marginTop: "8px" }}>{c.description}</p>}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "16px", paddingTop: "12px", borderTop: "1px solid rgba(255, 255, 255, 0.05)" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>
                  {c._count?.jobApplications || 0} Applications
                </span>

                {c.website && (
                  <a href={c.website} target="_blank" rel="noreferrer" style={{ fontSize: "0.8rem", color: "var(--primary-text)", display: "flex", alignItems: "center", gap: "4px", fontWeight: 600 }}>
                    Website <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Company Record">
        <form onSubmit={handleCreateCompany}>
          <div className="form-group">
            <label htmlFor="companylist-company-name" className="form-label">Company Name *</label>
            <input id="companylist-company-name" type="text" className="form-input" placeholder="e.g. Acme Corporation" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
            <div className="form-group">
              <label htmlFor="companylist-industry" className="form-label">Industry</label>
              <input id="companylist-industry" type="text" className="form-input" placeholder="e.g. Fintech / AI" value={industry} onChange={(e) => setIndustry(e.target.value)} />
            </div>

            <div className="form-group">
              <label htmlFor="companylist-location" className="form-label">Location</label>
              <input id="companylist-location" type="text" className="form-input" placeholder="e.g. San Francisco, CA" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="companylist-website" className="form-label">Website</label>
            <input id="companylist-website" type="url" className="form-input" placeholder="https://acme.tech" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          <div className="form-group">
            <label htmlFor="companylist-description" className="form-label">Description</label>
            <textarea id="companylist-description" className="form-textarea" placeholder="Company mission or notes..." value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "12px" }} disabled={submitting}>
            {submitting ? "Saving..." : "Create Company"}
          </button>
        </form>
      </Modal>
    </div>
  );
};
