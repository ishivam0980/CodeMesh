import React, { useState } from "react";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

export const AddAnnotationForm = ({ onSubmit, loading = false }) => {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const { tokens } = useWorkspaceTheme();

  const maxLength = 500;
  const isOverLimit = text.length > maxLength;
  const isEmpty = !text.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isEmpty) {
      setError("Annotation cannot be empty");
      return;
    }
    if (isOverLimit) {
      setError("Annotation exceeds maximum 500 characters");
      return;
    }

    setError("");
    try {
      await onSubmit(text.trim());
      setText("");
    } catch (err) {
      setError(err.message || "Failed to add note.");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      handleSubmit(e);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ position: "relative" }}>
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={handleKeyDown}
          placeholder="Leave a note or comment on this node... (Ctrl+Enter to submit)"
          rows={3}
          style={{
            width: "100%",
            background: tokens.surface,
            border: error || isOverLimit
              ? `1px solid ${tokens.danger}`
              : `1px solid ${tokens.border}`,
            borderRadius: 8,
            padding: "10px 12px 24px 12px",
            color: tokens.text,
            fontSize: 12.5,
            fontFamily: "inherit",
            resize: "vertical",
            minHeight: 70,
            outline: "none",
            boxSizing: "border-box",
          }}
        />

        {/* Character Counter */}
        <div
          style={{
            position: "absolute",
            bottom: 7,
            right: 10,
            fontSize: 10,
            fontFamily: "monospace",
            color: isOverLimit ? "#f85149" : text.length > 450 ? "#e3b341" : "#64748b",
            userSelect: "none",
            pointerEvents: "none",
          }}
        >
          {text.length}/{maxLength}
        </div>
      </div>

      {/* Inline Validation Error */}
      {error && (
        <div style={{ fontSize: 11, color: "#f85149", display: "flex", alignItems: "center", gap: 4 }}>
          <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>
      )}

      {/* Submit Button */}
        <button
        type="submit"
        disabled={loading || isOverLimit || isEmpty}
        style={{
          alignSelf: "flex-end",
          padding: "6px 14px",
          borderRadius: 7,
          background: loading || isOverLimit || isEmpty ? tokens.bgSubtle : tokens.blue,
          color: loading || isOverLimit || isEmpty ? tokens.textFaint : "#ffffff",
          fontSize: 12,
          fontWeight: 700,
          border: `1px solid ${loading || isOverLimit || isEmpty ? tokens.border : tokens.blue}`,
          cursor: loading || isOverLimit || isEmpty ? "not-allowed" : "pointer",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        {loading ? (
          <>
            <svg
              className="animate-spin"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" />
            </svg>
            <span>Adding...</span>
          </>
        ) : (
          <>
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Note</span>
          </>
        )}
      </button>
    </form>
  );
};

export default AddAnnotationForm;
