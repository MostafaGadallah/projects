import React, { useEffect, useState } from "react";
import { contactApi } from "../../api/contact.api";
import { Contact } from "../../types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { EmptyState } from "../../components/common/EmptyState";
import { Users, Mail, Phone, Building2, Trash2 } from "lucide-react";

export const ContactList: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<Contact[]>([]);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const res = await contactApi.getAll({ limit: 100 });
      setContacts(res.data || []);
    } catch (err) {
      console.error("Failed to load contacts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this contact?")) return;
    try {
      await contactApi.delete(id);
      fetchContacts();
    } catch (err) {
      alert("Failed to delete contact");
    }
  };

  if (loading) return <LoadingSpinner message="Loading contacts directory..." />;

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-main)" }}>Contacts Directory</h1>
        <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "2px" }}>
          Recruiters, hiring managers, and referral contacts
        </p>
      </div>

      {contacts.length === 0 ? (
        <EmptyState title="No contacts added" description="Contacts added on applications or companies will appear here." />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
          {contacts.map((c) => (
            <div key={c.id} className="glass-panel" style={{ padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                  <div>
                    <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--text-main)" }}>{c.name}</h3>
                    <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{c.jobTitle || "Recruiter / Contact"}</p>
                  </div>
                  <button onClick={() => handleDelete(c.id)} className="btn btn-danger" style={{ padding: "4px 8px" }}>
                    <Trash2 size={14} />
                  </button>
                </div>

                {c.company && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.82rem", color: "var(--primary-text)", marginTop: "8px" }}>
                    <Building2 size={14} /> {c.company.name}
                  </div>
                )}

                {c.email && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "6px" }}>
                    <Mail size={14} /> {c.email}
                  </div>
                )}

                {c.phone && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "6px" }}>
                    <Phone size={14} /> {c.phone}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
