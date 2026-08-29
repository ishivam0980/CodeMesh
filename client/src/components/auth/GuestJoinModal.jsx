import React, { useState } from "react";
import api from "../../utils/api.js";
import { useAuth } from "../../store/authStore.jsx";

export const GuestJoinModal = ({ roomId, onJoined }) => {
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { setGuestSession } = useAuth();

  const handleJoin = async (e) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed || trimmed.length < 2) {
      setError("Please enter a display name (at least 2 characters).");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await api.post(`/api/rooms/${roomId}/join-guest`, {
        displayName: trimmed,
      });

      const { guestToken, displayName: joinedName } = response.data;
      setGuestSession({
        guestToken,
        roomId,
        displayName: joinedName,
        isGuest: true,
      });

      if (onJoined) {
        onJoined({ guestToken, displayName: joinedName });
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.message ||
        "Failed to join room. Please check the link."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(5, 8, 15, 0.85)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 16,
        userSelect: "none",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#161b22",
          border: "1px solid #30363d",
          borderRadius: 16,
          padding: 28,
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.7)",
          color: "#e6edf3",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 14px",
              boxShadow: "0 0 20px rgba(16, 185, 129, 0.3)",
            }}
          >
            <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#000" strokeWidth="2.5">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#f0f6fc" }}>
            Join CodeMesh Room
          </h2>
          <p style={{ fontSize: 13, color: "#8b949e", marginTop: 6, marginBottom: 0 }}>
            You've been invited to explore this codebase interactively.
          </p>
        </div>

        {error && (
          <div
            style={{
              background: "rgba(248, 81, 73, 0.12)",
              border: "1px solid rgba(248, 81, 73, 0.35)",
              color: "#f85149",
              borderRadius: 8,
              padding: "10px 14px",
              fontSize: 12,
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleJoin}>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#8b949e", marginBottom: 6 }}>
            Your Display Name
          </label>
          <input
            type="text"
            required
            autoFocus
            maxLength={30}
            placeholder="e.g. Alex (Reviewer)"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            style={{
              width: "100%",
              padding: "10px 14px",
              borderRadius: 8,
              background: "#0d1117",
              border: "1px solid #30363d",
              color: "#e6edf3",
              fontSize: 14,
              outline: "none",
              marginBottom: 20,
              boxSizing: "border-box",
            }}
          />

          <button
            type="submit"
            disabled={submitting}
            style={{
              width: "100%",
              padding: "11px 16px",
              borderRadius: 8,
              background: "linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)",
              color: "#000",
              fontWeight: 700,
              fontSize: 14,
              border: "none",
              cursor: submitting ? "not-allowed" : "pointer",
              boxShadow: "0 4px 16px rgba(16, 185, 129, 0.3)",
              transition: "opacity 0.15s ease",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting ? "Joining Room..." : "Enter Room as Guest"}
          </button>
        </form>

        <p style={{ fontSize: 11, color: "#6e7681", textAlign: "center", marginTop: 18, marginBottom: 0 }}>
          Room ID: <code style={{ color: "#58a6ff" }}>{roomId}</code> (Read-only access)
        </p>
      </div>
    </div>
  );
};

export default GuestJoinModal;

