import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { knowledgeApi, getErrorMessage } from "../../api/client";
import { KnowledgeArticle } from "../../types";
import { ArrowLeft, BookOpen, Folder, Calendar, User, Tag } from "lucide-react";

export const ArticleView: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<KnowledgeArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchArticle = async () => {
      if (!slug) return;
      try {
        setLoading(true);
        setError(null);
        const res = await knowledgeApi.getArticleBySlug(slug);
        if (res.data.success) {
          setArticle(res.data.data);
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [slug]);

  if (loading) {
    return (
      <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
        <div className="spinner" style={{ margin: "0 auto 1rem auto" }}></div>
        Loading article...
      </div>
    );
  }

  if (error || !article) {
    return (
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        <Link to="/knowledge" className="btn btn-secondary btn-sm" style={{ marginBottom: "1rem" }}>
          <ArrowLeft size={16} /> Back to Knowledge Base
        </Link>
        <div className="card" style={{ color: "#c53030", padding: "1.5rem" }}>
          {error || "Article not found or restricted."}
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <Link to="/knowledge" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} /> Back to Knowledge Base
        </Link>
      </div>

      <article className="card" style={{ padding: "2.5rem 2rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem", color: "#4f46e5", fontWeight: 600, marginBottom: "0.75rem" }}>
          <Folder size={16} /> {article.category?.name || "Support Article"}
        </div>

        <h1 style={{ fontSize: "2rem", fontWeight: 800, color: "#0f172a", marginBottom: "1rem", lineHeight: 1.3 }}>
          {article.title}
        </h1>

        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", fontSize: "0.8125rem", color: "#64748b", paddingBottom: "1.5rem", borderBottom: "1px solid #e2e8f0", marginBottom: "1.5rem" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
            <Calendar size={14} /> Updated {new Date(article.updatedAt).toLocaleDateString()}
          </span>
          {article.createdBy && (
            <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
              <User size={14} /> Authored by {article.createdBy.name}
            </span>
          )}
        </div>

        <div
          style={{
            fontSize: "1rem",
            color: "#334155",
            lineHeight: 1.8,
            whiteSpace: "pre-wrap",
          }}
        >
          {article.content}
        </div>

        {article.tags && (
          <div style={{ marginTop: "2rem", paddingTop: "1.5rem", borderTop: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <Tag size={16} color="#64748b" />
            {article.tags.split(",").map((tag, idx) => (
              <span key={idx} className="badge" style={{ backgroundColor: "#f1f5f9", color: "#475569" }}>
                {tag.trim()}
              </span>
            ))}
          </div>
        )}
      </article>
    </div>
  );
};
