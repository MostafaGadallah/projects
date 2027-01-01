import React, { useState, useEffect } from "react";
import { knowledgeApi, categoriesApi, getErrorMessage } from "../../api/client";
import { KnowledgeArticle, Category, ArticleStatus, UserRole } from "../../types";
import { useAuth } from "../../context/AuthContext";
import {
  BookOpen,
  PlusCircle,
  Edit,
  Trash2,
  CheckCircle,
  Archive,
  Search,
  RefreshCw,
  X,
  AlertCircle,
} from "lucide-react";

export const AdminKnowledgeBase: React.FC = () => {
  const { user } = useAuth();
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<ArticleStatus>(ArticleStatus.DRAFT);
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAdminArticles = async () => {
    try {
      setLoading(true);
      setError(null);
      const [articlesRes, categoriesRes] = await Promise.all([
        knowledgeApi.getAdminArticles({
          search: search || undefined,
          status: statusFilter ? (statusFilter as ArticleStatus) : undefined,
          limit: 100,
        }),
        categoriesApi.getCategories(),
      ]);

      if (articlesRes.data.success) {
        setArticles(articlesRes.data.data);
      }
      if (categoriesRes.data.success) {
        setCategories(categoriesRes.data.data);
        if (categoriesRes.data.data.length > 0 && !categoryId) {
          setCategoryId(categoriesRes.data.data[0].id);
        }
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminArticles();
  }, [statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAdminArticles();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setContent("");
    setStatus(ArticleStatus.DRAFT);
    setTags("");
    if (categories.length > 0) setCategoryId(categories[0].id);
    setShowModal(true);
  };

  const handleOpenEditModal = (article: KnowledgeArticle) => {
    setEditingId(article.id);
    setTitle(article.title);
    setSlug(article.slug);
    setContent(article.content);
    setCategoryId(article.categoryId);
    setStatus(article.status);
    setTags(article.tags);
    setShowModal(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content || !categoryId) {
      alert("Please fill in title, category, and content.");
      return;
    }

    try {
      setSaving(true);
      const tagArray = tags.split(",").map((t) => t.trim()).filter(Boolean);

      if (editingId) {
        await knowledgeApi.updateArticle(editingId, {
          title,
          slug: slug || undefined,
          content,
          categoryId,
          status,
          tags: tagArray,
        });
      } else {
        await knowledgeApi.createArticle({
          title,
          slug: slug || undefined,
          content,
          categoryId,
          status,
          tags: tagArray,
        });
      }

      setShowModal(false);
      await fetchAdminArticles();
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await knowledgeApi.publishArticle(id);
      await fetchAdminArticles();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await knowledgeApi.archiveArticle(id);
      await fetchAdminArticles();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this knowledge article?")) return;
    try {
      await knowledgeApi.deleteArticle(id);
      await fetchAdminArticles();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 className="page-title">Manage Knowledge Base Articles</h1>
          <p style={{ fontSize: "0.875rem", color: "#64748b" }}>
            Create, edit, publish, and archive support knowledge articles
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreateModal}>
          <PlusCircle size={18} /> Create Article
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: "1rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "3fr 1fr auto", gap: "0.75rem" }}>
          <div style={{ position: "relative" }}>
            <Search size={18} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: "2.5rem" }}
              placeholder="Search title, content, or tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value={ArticleStatus.DRAFT}>DRAFT</option>
            <option value={ArticleStatus.PUBLISHED}>PUBLISHED</option>
            <option value={ArticleStatus.ARCHIVED}>ARCHIVED</option>
          </select>

          <button className="btn btn-secondary" onClick={fetchAdminArticles}
            aria-label="Refresh the article list">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Articles Table */}
      <div className="card">
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
            <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
            Loading articles...
          </div>
        ) : error ? (
          <div style={{ color: "#c53030", padding: "1rem" }}>{error}</div>
        ) : articles.length === 0 ? (
          <div className="empty-state">
            <BookOpen className="empty-state-icon" size={48} />
            <h3>No articles found</h3>
            <p>Create your first support article or adjust search filters.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Slug</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Created By</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((art) => (
                  <tr key={art.id}>
                    <td style={{ fontWeight: 600 }}>{art.title}</td>
                    <td style={{ fontFamily: "monospace", fontSize: "0.8125rem" }}>{art.slug}</td>
                    <td>{art.category?.name || "General"}</td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          backgroundColor:
                            art.status === ArticleStatus.PUBLISHED
                              ? "#dcfce7"
                              : art.status === ArticleStatus.DRAFT
                              ? "#fef3c7"
                              : "#f1f5f9",
                          color:
                            art.status === ArticleStatus.PUBLISHED
                              ? "#166534"
                              : art.status === ArticleStatus.DRAFT
                              ? "#92400e"
                              : "#475569",
                        }}
                      >
                        {art.status}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.8125rem", color: "#64748b" }}>
                      {art.createdBy?.name || "Admin"}
                    </td>
                    <td style={{ fontSize: "0.8125rem", color: "#64748b" }}>
                      {new Date(art.updatedAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.375rem" }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenEditModal(art)}
                          title="Edit Article"
                        >
                          <Edit size={14} />
                        </button>

                        {art.status !== ArticleStatus.PUBLISHED && (
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ color: "#166534" }}
                            onClick={() => handlePublish(art.id)}
                            title="Publish Article"
                          >
                            <CheckCircle size={14} /> Publish
                          </button>
                        )}

                        {art.status === ArticleStatus.PUBLISHED && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleArchive(art.id)}
                            title="Archive Article"
                          >
                            <Archive size={14} /> Archive
                          </button>
                        )}

                        {user?.role === UserRole.ADMIN && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(art.id)}
                            title="Delete Article"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "700px" }}>
            <div className="modal-header">
              <h3 style={{ fontSize: "1.125rem", fontWeight: 700 }}>
                {editingId ? "Edit Knowledge Base Article" : "Create New Knowledge Base Article"}
              </h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveArticle}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="adminknowledgebase-article-title" className="form-label">Article Title *</label>
                  <input id="adminknowledgebase-article-title"
                    type="text"
                    className="form-input"
                    placeholder="e.g. How to Reset Your Account Password"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div className="form-group">
                    <label htmlFor="adminknowledgebase-category" className="form-label">Category *</label>
                    <select id="adminknowledgebase-category"
                      className="form-select"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      required
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="adminknowledgebase-status" className="form-label">Status</label>
                    <select id="adminknowledgebase-status"
                      className="form-select"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ArticleStatus)}
                    >
                      <option value={ArticleStatus.DRAFT}>DRAFT</option>
                      <option value={ArticleStatus.PUBLISHED}>PUBLISHED</option>
                      <option value={ArticleStatus.ARCHIVED}>ARCHIVED</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="adminknowledgebase-custom-slug-optional" className="form-label">Custom Slug (Optional)</label>
                  <input id="adminknowledgebase-custom-slug-optional"
                    type="text"
                    className="form-input"
                    placeholder="how-to-reset-password"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="adminknowledgebase-tags-comma-separated" className="form-label">Tags (Comma-separated)</label>
                  <input id="adminknowledgebase-tags-comma-separated"
                    type="text"
                    className="form-input"
                    placeholder="password, reset, account, login"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="adminknowledgebase-article-content-markdown-supported" className="form-label">Article Content (Markdown supported) *</label>
                  <textarea id="adminknowledgebase-article-content-markdown-supported"
                    className="form-textarea"
                    rows={8}
                    placeholder="Write the full support article content here..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving Article..." : editingId ? "Update Article" : "Create Article"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
