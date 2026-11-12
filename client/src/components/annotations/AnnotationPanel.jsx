import React, { useState } from "react";
import AddAnnotationForm from "./AddAnnotationForm.jsx";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

/**
 * Formats timestamp to human friendly relative string
 */
const formatRelativeTime = (timestamp) => {
  if (!timestamp) return "just now";
  const date = new Date(timestamp);
  const now = new Date();
  const diffInSec = Math.floor((now - date) / 1000);

  if (diffInSec < 10) return "just now";
  if (diffInSec < 60) return `${diffInSec}s ago`;
  const diffInMin = Math.floor(diffInSec / 60);
  if (diffInMin < 60) return `${diffInMin}m ago`;
  const diffInHours = Math.floor(diffInMin / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;
  return date.toLocaleDateString();
};

export const AnnotationPanel = ({
  node,
  annotations = [],
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onClose,
  currentActorName = "",
  currentActorId = "",
  isRoomOwner = false,
  loading = false,
}) => {
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const { tokens } = useWorkspaceTheme();

  if (!node) return null;

  const nodeLabel = node.data?.label || node.id;
  const filePath = node.data?.filePath || "";

  const handleStartEdit = (ann) => {
    setEditingId(ann._id);
    setEditText(ann.text);
    setEditError("");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText("");
    setEditError("");
  };

  const handleSaveEdit = async (annotationId) => {
    if (!editText.trim()) {
      setEditError("Annotation cannot be empty.");
      return;
    }
    if (editText.length > 500) {
      setEditError("Annotation cannot exceed 500 characters.");
      return;
    }

    setEditLoading(true);
    setEditError("");
    try {
      if (onUpdateAnnotation) {
        await onUpdateAnnotation(annotationId, editText.trim());
      }
      setEditingId(null);
    } catch (err) {
      setEditError(err.message || "Failed to update note.");
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async (annotationId) => {
    const confirmed = window.confirm("Are you sure you want to delete this annotation?");
    if (!confirmed) return;

    setDeletingId(annotationId);
    try {
      if (onDeleteAnnotation) {
        await onDeleteAnnotation(annotationId);
      }
    } catch (err) {
      alert(err.message || "Failed to delete note.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      style={{
        position: "absolute",
        top: 12,
        right: 12,
        width: "min(350px, calc(100% - 24px))",
        maxHeight: "calc(100% - 24px)",
        background: tokens.surfaceElevated,
        backdropFilter: "blur(16px)",
        border: `1px solid ${tokens.border}`,
        borderRadius: 12,
        boxShadow: tokens.shadowLg,
        display: "flex",
        flexDirection: "column",
        zIndex: 45,
        overflow: "hidden",
        animation: "fadeIn 0.18s ease-out",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
      }}
    >
      {/* ─── Header ─── */}
      <div
        style={{
          padding: "12px 16px",
          borderBottom: `1px solid ${tokens.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: tokens.surfaceMuted,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: tokens.amber,
              flexShrink: 0,
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: tokens.text,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
              title={nodeLabel}
            >
              Annotations on {nodeLabel}
            </div>
            {filePath && (
              <div
                style={{
                  fontSize: 10,
                  color: tokens.textMuted,
                  fontFamily: "monospace",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
                title={filePath}
              >
                {filePath}
              </div>
            )}
          </div>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          style={{
            background: "transparent",
            border: "none",
            color: tokens.textMuted,
            cursor: "pointer",
            padding: 4,
            borderRadius: 6,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          title="Close panel"
        >
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* ─── Annotations List ─── */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "14px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          maxHeight: 320,
        }}
      >
        {annotations.length === 0 ? (
          <div
            style={{
              padding: "24px 12px",
              textAlign: "center",
              color: "#64748b",
              fontSize: 12,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "rgba(227, 179, 65, 0.1)",
                border: "1px solid rgba(227, 179, 65, 0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#e3b341",
              }}
            >
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
                />
              </svg>
            </div>
            <div>No annotations yet.</div>
            <div style={{ fontSize: 11, color: "#475569" }}>Be the first to leave a note on this node.</div>
          </div>
        ) : (
          annotations.map((ann, idx) => {
            const isEditing = editingId === ann._id;
            const isDeleting = deletingId === ann._id;
            const canManage =
              isRoomOwner ||
              ann.authorName === currentActorName ||
              (currentActorId && ann.authorId === currentActorId) ||
              !ann.authorId;

            return (
              <div
                key={ann._id || idx}
                style={{
                  background: tokens.surfaceMuted,
                  border: isEditing
                    ? `1px solid ${tokens.blue}`
                    : `1px solid ${tokens.border}`,
                  borderRadius: 8,
                  padding: "10px 12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  opacity: isDeleting ? 0.4 : 1,
                }}
              >
                {/* Header: Author + Timestamp + Actions */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: 11,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span
                      style={{
                        fontWeight: 700,
                        color: tokens.blue,
                      }}
                    >
                      {ann.authorName || "Collaborator"}
                    </span>
                    <span style={{ color: tokens.textMuted, fontSize: 10 }}>
                      {formatRelativeTime(ann.createdAt)}
                      {ann.updatedAt && " (edited)"}
                    </span>
                  </div>

                  {/* Edit / Delete Action Buttons */}
                  {canManage && !isEditing && (
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(ann)}
                        title="Edit annotation"
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "#64748b",
                          padding: 2,
                          cursor: "pointer",
                          borderRadius: 4,
                          display: "flex",
                          alignItems: "center",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = "#38bdf8")}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "#64748b")}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(ann._id)}
                        disabled={isDeleting}
                        title="Delete annotation"
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "#64748b",
                          padding: 2,
                          cursor: isDeleting ? "not-allowed" : "pointer",
                          borderRadius: 4,
                          display: "flex",
                          alignItems: "center",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = "#f85149")}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "#64748b")}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>

                {/* Annotation Body: Text or Inline Edit Form */}
                {isEditing ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 2 }}>
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={2}
                      maxLength={500}
                      style={{
                        width: "100%",
                        background: "#0d1117",
                        border: editError ? "1px solid #f85149" : "1px solid rgba(255, 255, 255, 0.15)",
                        borderRadius: 6,
                        padding: "6px 8px",
                        color: "#e6edf3",
                        fontSize: 11,
                        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
                        resize: "vertical",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />

                    {editError && (
                      <div style={{ fontSize: 10, color: "#f85149" }}>{editError}</div>
                    )}

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontSize: 10, color: "#64748b", fontFamily: "monospace" }}>
                        {editText.length}/500
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          style={{
                            padding: "3px 8px",
                            fontSize: 10,
                            borderRadius: 4,
                            background: "transparent",
                            border: "1px solid rgba(255, 255, 255, 0.15)",
                            color: "#94a3b8",
                            cursor: "pointer",
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(ann._id)}
                          disabled={editLoading || !editText.trim()}
                          style={{
                            padding: "3px 8px",
                            fontSize: 10,
                            fontWeight: 700,
                            borderRadius: 4,
                            background: "#38bdf8",
                            border: "none",
                            color: "#090d16",
                            cursor: editLoading || !editText.trim() ? "not-allowed" : "pointer",
                          }}
                        >
                          {editLoading ? "Saving..." : "Save"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p
                    style={{
                      margin: 0,
                      fontSize: 12,
                      lineHeight: 1.5,
                      color: tokens.textSecondary,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                    }}
                  >
                    {ann.text}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ─── Footer: Add Annotation Form ─── */}
      <div
        style={{
          padding: "12px 16px",
          borderTop: `1px solid ${tokens.border}`,
          background: tokens.surfaceMuted,
        }}
      >
        <AddAnnotationForm onSubmit={onAddAnnotation} loading={loading} />
      </div>
    </div>
  );
};

export default AnnotationPanel;
