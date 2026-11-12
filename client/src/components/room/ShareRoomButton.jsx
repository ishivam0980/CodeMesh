import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api.js";
import { useViewport } from "../../hooks/useViewport.js";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

export const ShareRoomButton = ({ sessionId, openUpward = true, compactLabel = false }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const navigate = useNavigate();
  const { isMobile } = useViewport();
  const { tokens } = useWorkspaceTheme();

  const handleCreateRoom = async () => {
    if (loading || !sessionId) return;
    setLoading(true);
    setError(null);

    try {
      const response = await api.post("/api/rooms", { sessionId });
      const { roomId, shareLink } = response.data;
      const roomUrl = shareLink || `${window.location.origin}/room/${roomId}`;

      try {
        await navigator.clipboard.writeText(roomUrl);
      } catch {
        // Clipboard permission might be restricted in non-HTTPS contexts
      }

      // Immediately move the creator into the live collaborative room so presence & Yjs connect
      navigate(`/room/${roomId}`, {
        state: { justCreated: true, shareLink: roomUrl },
      });
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Failed to generate shareable room."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        onClick={handleCreateRoom}
        disabled={loading}
        title="Create a live multiplayer room and copy invite link"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 5,
          height: compactLabel ? 36 : 26,
          padding: "0 10px",
          borderRadius: compactLabel ? 9 : 7,
          background: tokens.blueBg,
          border: `1px solid ${tokens.blueBorder}`,
          color: tokens.blue,
          fontSize: 11.5,
          fontWeight: 600,
          cursor: loading ? "wait" : "pointer",
          whiteSpace: "nowrap",
        }}
      >
        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
          />
        </svg>
        <span>{loading ? "Starting Room…" : compactLabel ? "Share" : "Share Room"}</span>
      </button>

      {error && (
        <div
          style={
            isMobile
              ? {
                  position: "fixed",
                  left: 12,
                  right: 12,
                  bottom: 66,
                  background: tokens.surface,
                  border: `1px solid ${tokens.dangerBorder}`,
                  borderRadius: 12,
                  padding: 14,
                  boxShadow: tokens.shadowLg,
                  zIndex: 90,
                  color: tokens.danger,
                  fontSize: 12,
                }
              : {
                  position: "absolute",
                  ...(openUpward
                    ? { bottom: "calc(100% + 10px)" }
                    : { top: "calc(100% + 10px)" }),
                  right: 0,
                  width: 280,
                  background: tokens.surface,
                  border: `1px solid ${tokens.dangerBorder}`,
                  borderRadius: 10,
                  padding: 12,
                  boxShadow: tokens.shadowLg,
                  zIndex: 80,
                  color: tokens.danger,
                  fontSize: 12,
                }
          }
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              style={{ background: "transparent", border: "none", color: tokens.textMuted, cursor: "pointer" }}
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShareRoomButton;
