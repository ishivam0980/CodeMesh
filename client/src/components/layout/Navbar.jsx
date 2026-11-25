import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../store/authStore.jsx";
import PresenceBadges from "../collab/PresenceBadges.jsx";
import { useViewport } from "../../hooks/useViewport.js";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

const Navbar = ({
  sessionId = null,
  roomId = null,
  actorName = null,
  isGuest = false,
  participants = [],
}) => {
  const [copied, setCopied] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { isCompact, isMobile } = useViewport();
  const { theme, tokens, toggleTheme } = useWorkspaceTheme();

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const badgeLabel = roomId
    ? isCompact
      ? roomId
      : `Room: ${roomId}`
    : sessionId
    ? isCompact
      ? `${sessionId.slice(0, 6)}…`
      : `session: ${sessionId.slice(0, 8)}…`
    : null;

  return (
    <header
      style={{
        height: 50,
        width: "100%",
        background: tokens.surfaceElevated,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        borderBottom: `1px solid ${tokens.border}`,
        padding: isCompact ? "0 10px" : "0 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: isCompact ? 6 : 12,
        flexShrink: 0,
        zIndex: 40,
        userSelect: "none",
        boxSizing: "border-box",
      }}
    >
      {/* Left: Brand & Dashboard */}
      <div style={{ display: "flex", alignItems: "center", gap: isCompact ? 7 : 12, minWidth: 0 }}>
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: isCompact ? 6 : 9,
            textDecoration: "none",
            color: tokens.text,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 29,
              height: 29,
              borderRadius: 8,
              background: "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(16, 185, 129, 0.28)",
            }}
          >
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
          </div>
          {!isCompact && (
            <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.3px", color: tokens.text }}>
              CodeMesh
            </span>
          )}
          {!isMobile && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: tokens.accentText,
                background: tokens.accentBg,
                border: `1px solid ${tokens.accentBorder}`,
                padding: "2px 8px",
                borderRadius: 999,
              }}
            >
              AST Visualizer
            </span>
          )}
        </Link>

        {user && !isMobile && (
          <Link
            to="/dashboard"
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: tokens.textMuted,
              textDecoration: "none",
              padding: "4px 8px",
              borderRadius: 6,
            }}
          >
            Dashboard
          </Link>
        )}
      </div>

      {/* Center: Room / Session chip + Presence */}
      <div style={{ display: "flex", alignItems: "center", gap: isCompact ? 6 : 10, minWidth: 0 }}>
        {badgeLabel && (
          <button
            type="button"
            onClick={handleCopyLink}
            title="Copy link"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: isCompact ? "4px 8px" : "4px 10px",
              borderRadius: 8,
              background: copied ? tokens.accentBg : tokens.blueBg,
              border: `1px solid ${copied ? tokens.accentBorder : tokens.blueBorder}`,
              color: copied ? tokens.accentText : tokens.blue,
              fontSize: 11,
              fontFamily: "monospace",
              fontWeight: 600,
              cursor: "pointer",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: copied ? tokens.accent : tokens.blue,
                display: "inline-block",
                flexShrink: 0,
              }}
            />
            <span>{copied ? "Copied!" : badgeLabel}</span>
          </button>
        )}

        {roomId && <PresenceBadges participants={participants} />}
      </div>

      {/* Right Controls: Theme Toggle + Upload + User */}
      <div style={{ display: "flex", alignItems: "center", gap: isCompact ? 5 : 8, flexShrink: 0 }}>
        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          style={{
            height: 30,
            padding: isCompact ? "0 8px" : "0 10px",
            borderRadius: 8,
            border: `1px solid ${tokens.border}`,
            background: tokens.surfaceMuted,
            color: tokens.textSecondary,
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 5,
            whiteSpace: "nowrap",
          }}
        >
          <span>{theme === "dark" ? "☀️" : "🌙"}</span>
          {!isMobile && <span>{theme === "dark" ? "Light" : "Dark"}</span>}
        </button>

        {/* Upload Button */}
        <Link
          to="/"
          title="Upload a new codebase"
          style={{
            height: 30,
            padding: isCompact ? "0 9px" : "0 11px",
            fontSize: 12,
            fontWeight: 600,
            color: "#ffffff",
            background: "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
            borderRadius: 8,
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            gap: 5,
            boxShadow: "0 2px 8px rgba(16, 185, 129, 0.22)",
          }}
        >
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          {!isCompact && <span>Upload</span>}
        </Link>

        {user ? (
          <div style={{ display: "flex", alignItems: "center", gap: isCompact ? 5 : 8 }}>
            <Link
              to="/dashboard"
              title="Dashboard"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                textDecoration: "none",
                color: tokens.text,
                fontSize: 12,
                fontWeight: 600,
                background: tokens.surfaceMuted,
                border: `1px solid ${tokens.border}`,
                padding: isCompact ? "3px" : "3px 9px 3px 4px",
                borderRadius: 999,
              }}
            >
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #10b981, #3b82f6)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 10,
                  fontWeight: 800,
                }}
              >
                {user.name.charAt(0).toUpperCase()}
              </div>
              {!isCompact && (
                <span style={{ maxWidth: 96, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {user.name}
                </span>
              )}
            </Link>

            {!isCompact && (
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  background: tokens.surface,
                  border: `1px solid ${tokens.border}`,
                  color: tokens.textMuted,
                  height: 30,
                  padding: "0 10px",
                  borderRadius: 8,
                  fontSize: 11.5,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Logout
              </button>
            )}
          </div>
        ) : isGuest && actorName ? (
          <div
            style={{
              background: tokens.amberBg,
              border: `1px solid ${tokens.amberBorder}`,
              color: tokens.amber,
              fontSize: 11,
              fontWeight: 600,
              padding: "4px 8px",
              borderRadius: 8,
              maxWidth: isCompact ? 76 : "none",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {isCompact ? actorName : `Guest: ${actorName}`}
          </div>
        ) : (
          <Link
            to="/login"
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: tokens.text,
              textDecoration: "none",
              padding: "5px 10px",
              borderRadius: 8,
              background: tokens.surfaceMuted,
              border: `1px solid ${tokens.border}`,
            }}
          >
            Log In
          </Link>
        )}
      </div>
    </header>
  );
};

export default Navbar;
