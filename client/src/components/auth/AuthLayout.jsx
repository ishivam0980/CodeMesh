import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useViewport } from "../../hooks/useViewport.js";

const HIGHLIGHTS = [
  {
    color: "#10b981",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    title: "Save & manage collaboration rooms",
    desc: "Revisit active 7-day AST sessions and share instant room links from your dashboard.",
  },
  {
    color: "#3b82f6",
    bg: "#eff6ff",
    border: "#bfdbfe",
    title: "Live Yjs multi-cursor & WebRTC voice",
    desc: "Edit files together conflict-free and jump on peer-to-peer voice calls in one click.",
  },
  {
    color: "#a855f7",
    bg: "#faf5ff",
    border: "#e9d5ff",
    title: "Dynamic ChromaDB + Groq RAG",
    desc: "Ask questions grounded in your latest synced codebase with automatic re-indexing.",
  },
];

/**
 * Shared form input with light-theme focus ring and built-in password visibility toggle.
 */
export const AuthField = ({
  label,
  type = "text",
  placeholder = "",
  value,
  onChange,
  required = false,
  autoFocus = false,
  minLength,
  autoComplete,
}) => {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  return (
    <div>
      <label
        style={{
          display: "block",
          fontSize: "12.5px",
          fontWeight: 600,
          color: "#334155",
          marginBottom: "6px",
        }}
      >
        {label}
      </label>
      <div style={{ position: "relative" }}>
        <input
          type={resolvedType}
          required={required}
          autoFocus={autoFocus}
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: "100%",
            padding: isPassword ? "11px 44px 11px 14px" : "11px 14px",
            borderRadius: "10px",
            background: "#f8fafc",
            border: focused ? "1px solid #10b981" : "1px solid #e2e8f0",
            boxShadow: focused ? "0 0 0 3px rgba(16,185,129,0.12)" : "none",
            color: "#0f172a",
            fontSize: "16px",
            lineHeight: 1.4,
            outline: "none",
            boxSizing: "border-box",
            transition: "border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease",
          }}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            style={{
              position: "absolute",
              right: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#64748b",
              padding: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {showPassword ? (
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
            ) : (
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * Primary gradient submit button matching UploadPage CTA styling.
 */
export const AuthSubmitButton = ({ loading, label, loadingLabel }) => (
  <button
    type="submit"
    disabled={loading}
    style={{
      width: "100%",
      marginTop: "6px",
      padding: "12px 16px",
      borderRadius: "10px",
      background: "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
      color: "#ffffff",
      fontWeight: 700,
      fontSize: "14.5px",
      border: "none",
      cursor: loading ? "not-allowed" : "pointer",
      boxShadow: "0 4px 16px rgba(16, 185, 129, 0.25)",
      transition: "opacity 0.15s ease, transform 0.15s ease",
      opacity: loading ? 0.72 : 1,
    }}
    onMouseEnter={(e) => {
      if (!loading) e.currentTarget.style.opacity = "0.92";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.opacity = loading ? "0.72" : "1";
    }}
  >
    {loading ? loadingLabel : label}
  </button>
);

/**
 * Light-theme responsive shell shared by LoginPage and RegisterPage, matching UploadPage.
 */
const AuthLayout = ({
  badgeText,
  title,
  subtitle,
  error,
  altPrompt,
  altLinkText,
  altLinkTo,
  children,
}) => {
  const { width, isCompact } = useViewport();
  const showSidePanel = width >= 920;

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)",
        color: "#0f172a",
        display: "flex",
        flexDirection: "column",
        overflowX: "hidden",
        fontFamily: "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif",
      }}
    >
      {/* ─── Sticky Header (matches UploadPage) ─── */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          borderBottom: "1px solid #f1f5f9",
          background: "rgba(255,255,255,0.90)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: isCompact ? "0 16px" : "0 28px",
            height: "56px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <Link
            to="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
            }}
          >
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "9px",
                background: "linear-gradient(135deg, #10b981, #3b82f6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 8px rgba(16,185,129,0.3)",
              }}
            >
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <span
              style={{
                fontSize: "15px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#0f172a",
              }}
            >
              CodeMesh
            </span>
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Link
              to={altLinkTo}
              style={{
                padding: isCompact ? "6px 10px" : "6px 14px",
                borderRadius: "8px",
                border: "1px solid #bbf7d0",
                background: "#f0fdf4",
                fontSize: "12.5px",
                fontWeight: 600,
                color: "#059669",
                textDecoration: "none",
                whiteSpace: "nowrap",
              }}
            >
              {altLinkText}
            </Link>
          </div>
        </div>
      </header>

      {/* ─── Main Body ─── */}
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: isCompact ? "24px 16px 36px" : "40px 28px 56px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: showSidePanel ? "1040px" : "440px",
            display: "grid",
            gridTemplateColumns: showSidePanel ? "minmax(0, 1.05fr) minmax(0, 440px)" : "minmax(0, 1fr)",
            gap: showSidePanel ? "56px" : "0",
            alignItems: "center",
          }}
        >
          {/* Left Context Column (Desktop >= 920px) */}
          {showSidePanel && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "4px 12px",
                  borderRadius: "999px",
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  color: "#059669",
                  marginBottom: "18px",
                  fontFamily: "monospace",
                }}
              >
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: "#10b981",
                    display: "inline-block",
                  }}
                />
                {badgeText}
              </div>

              <h2
                style={{
                  fontSize: "clamp(28px, 3.2vw, 40px)",
                  fontWeight: 800,
                  lineHeight: 1.1,
                  letterSpacing: "-0.03em",
                  color: "#0f172a",
                  margin: "0 0 14px 0",
                }}
              >
                See your codebase as a{" "}
                <span
                  style={{
                    background: "linear-gradient(135deg, #10b981, #3b82f6)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  living mesh.
                </span>
              </h2>

              <p
                style={{
                  fontSize: "15px",
                  lineHeight: 1.7,
                  color: "#475569",
                  margin: "0 0 28px 0",
                  maxWidth: "460px",
                }}
              >
                Turn any JavaScript, TypeScript, or Python ZIP into a live Tree-sitter AST graph,
                multiplayer Monaco workspace, WebRTC voice room, and grounded RAG assistant.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px", width: "100%", maxWidth: "460px" }}>
                {HIGHLIGHTS.map((item) => (
                  <div
                    key={item.title}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "12px",
                      padding: "14px 16px",
                      borderRadius: "14px",
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
                    }}
                  >
                    <span
                      style={{
                        width: "26px",
                        height: "26px",
                        borderRadius: "8px",
                        background: item.bg,
                        border: `1px solid ${item.border}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        marginTop: "1px",
                      }}
                    >
                      <span
                        style={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          background: item.color,
                        }}
                      />
                    </span>
                    <div>
                      <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0f172a", marginBottom: "2px" }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: "12.5px", lineHeight: 1.55, color: "#64748b" }}>
                        {item.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Right: Auth Card */}
          <div
            style={{
              width: "100%",
              minWidth: 0,
              borderRadius: "20px",
              border: "1px solid #e2e8f0",
              background: "#ffffff",
              boxShadow:
                "0 4px 6px -1px rgba(0,0,0,0.04), 0 20px 55px -12px rgba(16,185,129,0.12), 0 0 0 1px rgba(16,185,129,0.04)",
              overflow: "hidden",
            }}
          >
            {/* Top accent bar matching WorkspacePreview */}
            <div style={{ height: "3px", background: "linear-gradient(90deg, #10b981, #3b82f6, #a855f7)" }} />

            <div style={{ padding: isCompact ? "24px 20px 26px" : "32px 32px 30px" }}>
              {/* Card Header */}
              <div style={{ marginBottom: "24px", textAlign: showSidePanel ? "left" : "center" }}>
                {!showSidePanel && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "3px 10px",
                      borderRadius: "999px",
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#059669",
                      marginBottom: "14px",
                      fontFamily: "monospace",
                    }}
                  >
                    <span
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background: "#10b981",
                      }}
                    />
                    {badgeText}
                  </div>
                )}

                <h1
                  style={{
                    fontSize: isCompact ? "22px" : "25px",
                    fontWeight: 800,
                    margin: 0,
                    color: "#0f172a",
                    letterSpacing: "-0.025em",
                    lineHeight: 1.2,
                  }}
                >
                  {title}
                </h1>
                <p
                  style={{
                    fontSize: "13.5px",
                    color: "#64748b",
                    marginTop: "6px",
                    marginBottom: 0,
                    lineHeight: 1.55,
                  }}
                >
                  {subtitle}
                </p>
              </div>

              {error && (
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#b91c1c",
                    borderRadius: "10px",
                    padding: "10px 13px",
                    fontSize: "13px",
                    marginBottom: "18px",
                    lineHeight: 1.45,
                  }}
                >
                  {error}
                </div>
              )}

              {children}

              <p
                style={{
                  textAlign: "center",
                  fontSize: "13px",
                  color: "#64748b",
                  marginTop: "22px",
                  marginBottom: 0,
                }}
              >
                {altPrompt}{" "}
                <Link
                  to={altLinkTo}
                  style={{
                    color: "#059669",
                    textDecoration: "none",
                    fontWeight: 700,
                  }}
                >
                  {altLinkText}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthLayout;
