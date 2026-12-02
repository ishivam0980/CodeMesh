import React, { useState, useRef, useEffect } from "react";
import { useViewport } from "../../hooks/useViewport.js";

const formatBytes = (bytes, decimals = 1) => {
  if (!+bytes) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

const LOADING_STEPS = [
  "Unpacking ZIP archive...",
  "Running Tree-sitter AST parsers...",
  "Resolving function calls & classes...",
  "Detecting dead code & complexity...",
  "Rendering interactive graph...",
];

const UploadZone = ({ onUpload, loading = false, error = null }) => {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [loadingStep, setLoadingStep] = useState(0);
  const fileInputRef = useRef(null);
  const { isCompact, isTouch } = useViewport();

  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 1800);
    return () => {
      clearInterval(interval);
      setLoadingStep(0);
    };
  }, [loading]);

  const validateAndSetFile = (file) => {
    setValidationError("");
    if (!file) return;
    const isZip =
      file.name.toLowerCase().endsWith(".zip") ||
      file.type === "application/zip" ||
      file.type === "application/x-zip-compressed";
    if (!isZip) { setValidationError("Please select a valid ZIP archive (.zip)"); return; }
    if (file.size > 50 * 1024 * 1024) { setValidationError("File exceeds 50MB limit."); return; }
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.[0]) validateAndSetFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedFile || loading) return;
    onUpload?.(selectedFile);
  };

  const dropStyle = {
    width: "100%",
    maxWidth: "100%",
    boxSizing: "border-box",
    border: `2px dashed ${dragOver ? "#10b981" : "#d1d5db"}`,
    borderRadius: "16px",
    padding: isCompact ? "24px 14px" : "40px 24px",
    textAlign: "center",
    cursor: loading ? "not-allowed" : "pointer",
    background: dragOver ? "rgba(16,185,129,0.04)" : "#f9fafb",
    transition: "all 0.2s",
    opacity: loading ? 0.7 : 1,
    boxShadow: dragOver ? "0 0 24px rgba(16,185,129,0.12)" : "none",
  };

  return (
    <form onSubmit={handleSubmit} style={{ width: "100%", maxWidth: "100%", minWidth: 0, display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* Drop Zone */}
      <div
        style={dropStyle}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
        onDrop={handleDrop}
        onClick={() => !loading && fileInputRef.current?.click()}
        onMouseEnter={(e) => {
          if (!loading && !dragOver) e.currentTarget.style.borderColor = "rgba(16,185,129,0.6)";
        }}
        onMouseLeave={(e) => {
          if (!dragOver) e.currentTarget.style.borderColor = "#d1d5db";
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          onChange={(e) => e.target.files?.[0] && validateAndSetFile(e.target.files[0])}
          style={{ display: "none" }}
        />

        {/* Upload icon */}
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "14px",
            background: "rgba(16,185,129,0.1)",
            border: "1px solid rgba(16,185,129,0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
          }}
        >
          {loading ? (
            <svg
              width="26" height="26" fill="none" viewBox="0 0 24 24"
              style={{ animation: "spin 1s linear infinite", color: "#10b981" }}
              stroke="#10b981" strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" stroke="rgba(16,185,129,0.25)" strokeWidth="3" />
              <path fill="#10b981" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="#10b981" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          )}
        </div>

        <p style={{ fontSize: "14px", fontWeight: 500, color: "#1e293b", marginBottom: "6px" }}>
          <span style={{ color: "#10b981", textDecoration: "underline", textDecorationColor: "rgba(16,185,129,0.4)", cursor: "pointer" }}>
            {isTouch ? "Tap to browse" : "Click to browse"}
          </span>{" "}
          {isTouch ? "and select your project ZIP" : "or drag & drop your project ZIP"}
        </p>
        <p style={{ fontSize: "12px", color: "#475569" }}>
          JavaScript, TypeScript, JSX, TSX, Python — up to 50MB
        </p>
      </div>

      {/* Selected file card */}
      {selectedFile && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 16px",
            background: "rgba(16,185,129,0.06)",
            border: "1px solid rgba(16,185,129,0.2)",
            borderRadius: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
            <div
              style={{
                width: "36px", height: "36px", borderRadius: "8px",
                background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.2)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "monospace", fontWeight: 700, fontSize: "10px", color: "#10b981",
                flexShrink: 0,
              }}
            >
              ZIP
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: "13px", color: "#1e293b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {selectedFile.name}
              </div>
              <div style={{ fontSize: "11px", color: "#10b981", marginTop: "2px" }}>
                {formatBytes(selectedFile.size)} &nbsp;•&nbsp; Ready to parse
              </div>
            </div>
          </div>
          {!loading && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: "#475569", padding: "4px", borderRadius: "6px",
                display: "flex", alignItems: "center",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#f87171"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#475569"; }}
            >
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Error */}
      {(validationError || error) && (
        <div
          style={{
            padding: "12px 14px",
            background: "rgba(254,226,226,0.6)",
            border: "1px solid rgba(252,165,165,0.6)",
            borderRadius: "10px",
            fontSize: "13px",
            color: "#b91c1c",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <span>⚠</span>
          <span>{validationError || error}</span>
        </div>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={!selectedFile || loading}
        style={{
          width: "100%",
          padding: "14px",
          borderRadius: "12px",
          border: "none",
          cursor: !selectedFile || loading ? "not-allowed" : "pointer",
          fontWeight: 600,
          fontSize: "14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          transition: "opacity 0.2s, transform 0.1s",
          ...(
            !selectedFile || loading
              ? {
                  background: "#f1f5f9",
                  color: "#94a3b8",
                  border: "1px solid #e2e8f0",
                }
              : {
                  background: "linear-gradient(135deg, #10b981, #0ea5e9)",
                  color: "#fff",
                  boxShadow: "0 4px 20px rgba(16,185,129,0.25)",
                }
          ),
        }}
        onMouseEnter={(e) => {
          if (selectedFile && !loading) e.currentTarget.style.opacity = "0.88";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.opacity = "1";
        }}
        onMouseDown={(e) => {
          if (selectedFile && !loading) e.currentTarget.style.transform = "scale(0.99)";
        }}
        onMouseUp={(e) => {
          e.currentTarget.style.transform = "scale(1)";
        }}
      >
        {loading ? (
          <span style={{ animation: "fadePulse 1.5s ease-in-out infinite", color: "#059669", fontSize: "13px" }}>
            {LOADING_STEPS[loadingStep]}
          </span>
        ) : (
          <>
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Analyze & Generate Graph
          </>
        )}
      </button>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes fadePulse { 0%,100% { opacity:1; } 50% { opacity:0.55; } }
      `}</style>
    </form>
  );
};

export default UploadZone;
