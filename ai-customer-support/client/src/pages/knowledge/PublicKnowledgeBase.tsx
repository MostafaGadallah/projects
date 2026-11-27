import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { knowledgeApi, categoriesApi, getErrorMessage } from "../../api/client";
import { KnowledgeArticle, Category } from "../../types";
import { BookOpen, Search, Folder, Tag, ArrowRight, RefreshCw } from "lucide-react";

export const PublicKnowledgeBase: React.FC = () => {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchKnowledgeData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [articlesRes, categoriesRes] = await Promise.all([
        knowledgeApi.getPublicArticles({
          search: search || undefined,
          categoryId: selectedCategory || undefined,
          limit: 50,
        }),
        categoriesApi.getCategories(true),
      ]);

      if (articlesRes.data.success) {
        setArticles(articlesRes.data.data);
      }
      if (categoriesRes.data.success) {
        setCategories(categoriesRes.data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKnowledgeData();
  }, [selectedCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchKnowledgeData();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div>
      {/* Search Hero Banner */}
      <div
        className="card"
        style={{
          background: "linear-gradient(135deg, #0f172a, #1e293b)",
          color: "white",
          padding: "2.5rem 2rem",
          borderRadius: "16px",
          textAlign: "center",
          marginBottom: "2rem",
        }}
      >
        <div className="brand-icon" style={{ margin: "0 auto 1rem auto", width: "48px", height: "48px" }}>
          <BookOpen size={24} />
        </div>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>Knowledge Base & Help Center</h1>
        <p style={{ opacity: 0.8, maxWidth: "550px", margin: "0 auto 1.5rem auto", fontSize: "0.9375rem" }}>
          Find answers, setup guides, troubleshooting articles, and official product documentation
        </p>

        <div style={{ maxWidth: "600px", margin: "0 auto", position: "relative" }}>
          <Search size={20} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <input
            type="text"
            className="form-input"
            style={{
              paddingLeft: "3rem",
              paddingTop: "0.875rem",
              paddingBottom: "0.875rem",
              borderRadius: "9999px",
              border: "none",
              boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
              fontSize: "1rem",
            }}
            placeholder="Search articles, topics, billing, passwords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Category Pills */}
      <div style={{ display: "flex", gap: "0.5rem", overflowX: "auto", marginBottom: "1.5rem", paddingBottom: "0.25rem" }}>
        <button
          className={`btn btn-sm ${!selectedCategory ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setSelectedCategory("")}
        >
          All Categories
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            className={`btn btn-sm ${selectedCategory === c.id ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setSelectedCategory(c.id)}
          >
            <Folder size={14} /> {c.name}
          </button>
        ))}
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
          <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
          Searching knowledge base...
        </div>
      ) : error ? (
        <div className="card" style={{ color: "#ef4444" }}>{error}</div>
      ) : articles.length === 0 ? (
        <div className="empty-state card">
          <BookOpen className="empty-state-icon" size={48} />
          <h3>No published articles found</h3>
          <p>Try searching with different keywords or selecting another category.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.25rem" }}>
          {articles.map((art) => (
            <div key={art.id} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.75rem", color: "#4f46e5", fontWeight: 600, marginBottom: "0.5rem" }}>
                  <Folder size={14} /> {art.category?.name || "General"}
                </div>
                <h3 style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0f172a", marginBottom: "0.75rem" }}>
                  <Link to={`/knowledge/article/${art.slug}`} style={{ color: "#0f172a" }}>
                    {art.title}
                  </Link>
                </h3>
                <p style={{ fontSize: "0.875rem", color: "#64748b", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {art.content}
                </p>
              </div>

              <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid #f1f5f9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                  Updated {new Date(art.updatedAt).toLocaleDateString()}
                </span>
                <Link to={`/knowledge/article/${art.slug}`} className="btn btn-secondary btn-sm">
                  Read Article <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
