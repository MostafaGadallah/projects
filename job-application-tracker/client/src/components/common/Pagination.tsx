import React from "react";
import { PaginationMeta } from "../../types";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({ meta, onPageChange }) => {
  if (meta.totalPages <= 1) return null;

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "20px", padding: "12px 0" }}>
      <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
        Page <strong>{meta.page}</strong> of <strong>{meta.totalPages}</strong> ({meta.total} total items)
      </span>
      <div style={{ display: "flex", gap: "8px" }}>
        <button
          className="btn btn-secondary"
          disabled={!meta.hasPrevPage}
          onClick={() => onPageChange(meta.page - 1)}
          style={{ opacity: meta.hasPrevPage ? 1 : 0.4, cursor: meta.hasPrevPage ? "pointer" : "not-allowed" }}
        >
          <ChevronLeft size={16} /> Previous
        </button>
        <button
          className="btn btn-secondary"
          disabled={!meta.hasNextPage}
          onClick={() => onPageChange(meta.page + 1)}
          style={{ opacity: meta.hasNextPage ? 1 : 0.4, cursor: meta.hasNextPage ? "pointer" : "not-allowed" }}
        >
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
