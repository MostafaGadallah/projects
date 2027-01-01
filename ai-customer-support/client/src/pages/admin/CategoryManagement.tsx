import React, { useState, useEffect } from "react";
import { categoriesApi, getErrorMessage } from "../../api/client";
import { Category } from "../../types";
import { FolderKanban, PlusCircle, Edit, Trash2, RefreshCw, X } from "lucide-react";

export const CategoryManagement: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await categoriesApi.getCategories(false);
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setActive(true);
    setShowModal(true);
  };

  const handleOpenEditModal = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
    setActive(cat.active);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setSaving(true);
      if (editingId) {
        await categoriesApi.updateCategory(editingId, { name, slug: slug || undefined, description, active });
      } else {
        await categoriesApi.createCategory({ name, slug: slug || undefined, description, active });
      }
      setShowModal(false);
      await fetchCategories();
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this category?")) return;
    try {
      await categoriesApi.deleteCategory(id);
      await fetchCategories();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 className="page-title">Support Categories Management</h1>
          <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
            Define ticket categories, slugs, and descriptions for ticket routing
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreateModal}>
          <PlusCircle size={18} /> Create Category
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
            <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
            Loading categories...
          </div>
        ) : error ? (
          <div style={{ color: "#c53030", padding: "1rem" }}>{error}</div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Category Name</th>
                  <th>Slug</th>
                  <th>Description</th>
                  <th>Active Status</th>
                  <th>Tickets Count</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td style={{ fontFamily: "monospace", fontSize: "0.8125rem" }}>{c.slug}</td>
                    <td style={{ color: "#64748b", fontSize: "0.875rem" }}>{c.description || "N/A"}</td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: c.active ? "#dcfce7" : "#fee2e2",
                          color: c.active ? "#166534" : "#991b1b",
                        }}
                      >
                        {c.active ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td>
                      <span className="badge" style={{ backgroundColor: "#e0e7ff", color: "#3730a3" }}>
                        {c._count?.tickets || 0} tickets
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.375rem" }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleOpenEditModal(c)}>
                          <Edit size={14} /> Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: "1.125rem", fontWeight: 700 }}>
                {editingId ? "Edit Category" : "Create New Category"}
              </h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="categorymanagement-category-name" className="form-label">Category Name *</label>
                  <input id="categorymanagement-category-name"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Billing & Payments"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="categorymanagement-custom-slug-optional" className="form-label">Custom Slug (Optional)</label>
                  <input id="categorymanagement-custom-slug-optional"
                    type="text"
                    className="form-input"
                    placeholder="billing-payments"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="categorymanagement-description" className="form-label">Description</label>
                  <textarea id="categorymanagement-description"
                    className="form-textarea"
                    rows={3}
                    placeholder="Brief description of support topics covered by this category..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <input
                    type="checkbox"
                    id="activeToggle"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                  />
                  <label htmlFor="activeToggle" style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                    Active for Ticket Creation
                  </label>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update Category" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
