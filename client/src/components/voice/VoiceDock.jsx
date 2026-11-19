import React, { useEffect } from "react";
import { useViewport } from "../../hooks/useViewport.js";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

export const VoiceDock = ({
  isInCall,
  isMuted,
  isDeafened,
  voiceUsers = [],
  speakingUsers = new Set(),
  roomVoiceCount = 0,
  callError = null,
  joinVoice,
  leaveVoice,
  toggleMute,
  toggleDeafen,
  currentUser = {},
}) => {
  const { isMobile, isCompact } = useViewport();
  const { tokens } = useWorkspaceTheme();
  const bottomOffset = isMobile ? 68 : 24;
  // Global hotkey: 'M' or 'm' toggles mic mute when not in an input/editor
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isInCall) return;
      const target = e.target;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          target.closest(".monaco-editor"))
      ) {
        return;
      }
      if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        toggleMute();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isInCall, toggleMute]);

  // Collapsed: User is not yet in voice call
  if (!isInCall) {
    return (
      <div
        style={{
          position: "fixed",
          bottom: bottomOffset,
          right: isCompact ? 12 : 24,
          zIndex: 60,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 6,
        }}
      >
        {callError && (
          <div
            style={{
              background: "rgba(239, 68, 68, 0.95)",
              color: "#fff",
              padding: "6px 12px",
              borderRadius: 8,
              fontSize: 11,
              maxWidth: 280,
              boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>⚠️ {callError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={joinVoice}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            background: roomVoiceCount > 0 ? tokens.accentBg : tokens.surfaceElevated,
            backdropFilter: "blur(12px)",
            border: roomVoiceCount > 0 ? `1px solid ${tokens.accentBorder}` : `1px solid ${tokens.border}`,
            borderRadius: 999,
            color: roomVoiceCount > 0 ? tokens.accentText : tokens.text,
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: tokens.shadowLg,
            transition: "transform 0.15s ease",
          }}
        >
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: roomVoiceCount > 0 ? tokens.accent : tokens.surfaceMuted,
              border: roomVoiceCount > 0 ? "none" : `1px solid ${tokens.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: roomVoiceCount > 0 ? "#fff" : tokens.textMuted,
            }}
          >
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
              />
            </svg>
          </div>

          <span>{isCompact ? "Voice" : "Join Voice Call"}</span>

          {roomVoiceCount > 0 && (
            <span
              style={{
                fontSize: 10,
                padding: "2px 6px",
                borderRadius: 999,
                background: "#10b981",
                color: "#000",
                fontWeight: 700,
              }}
            >
              {roomVoiceCount} live
            </span>
          )}
        </button>
      </div>
    );
  }

  // Active Call Dock
  return (
    <div
      style={{
        position: "fixed",
        bottom: bottomOffset,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 60,
        display: "flex",
        alignItems: "center",
        gap: isCompact ? 10 : 16,
        padding: isCompact ? "7px 12px" : "8px 16px",
        maxWidth: "calc(100vw - 20px)",
        background: tokens.surfaceElevated,
        backdropFilter: "blur(16px)",
        border: `1px solid ${tokens.accentBorder}`,
        borderRadius: 18,
        boxShadow: tokens.shadowLg,
        userSelect: "none",
      }}
    >
      {/* Left: Status & Active Speakers */}
      <div style={{ display: "flex", alignItems: "center", gap: isCompact ? 8 : 10 }}>
        {!isCompact && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "#10b981",
                  boxShadow: "0 0 10px #10b981",
                  display: "inline-block",
                  animation: "pulse 2s infinite",
                }}
              />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: tokens.accentText, letterSpacing: "0.2px" }}>
                  Voice Connected
                </span>
                <span style={{ fontSize: 9, color: tokens.textMuted }}>
                  {voiceUsers.length + 1} participant{voiceUsers.length > 0 ? "s" : ""}
                </span>
              </div>
            </div>

            {/* Vertical divider */}
            <div style={{ width: 1, height: 24, background: tokens.border }} />
          </>
        )}

        {/* Avatars of people in call */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {/* Self Avatar */}
          <div
            title={`You (${currentUser?.name || "Me"})${isMuted ? " - Muted" : ""}`}
            style={{
              position: "relative",
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: currentUser?.color || "#10b981",
              color: "#000",
              fontWeight: 700,
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: speakingUsers.has("self") || (!isMuted && speakingUsers.size > 0)
                ? "0 0 0 2.5px #10b981, 0 0 12px rgba(16, 185, 129, 0.6)"
                : "none",
              transition: "all 0.15s ease",
            }}
          >
            {(currentUser?.name || "Me").charAt(0).toUpperCase()}

            {isMuted && (
              <span
                style={{
                  position: "absolute",
                  bottom: -2,
                  right: -2,
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  background: "#ef4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontSize: 7,
                  border: "1.5px solid #0d1117",
                }}
              >
                ✕
              </span>
            )}
          </div>

          {/* Remote Peers Avatars */}
          {voiceUsers.map((user) => {
            const isSpeaking = speakingUsers.has(user.socketId);
            return (
              <div
                key={user.socketId}
                title={`${user.displayName || "Participant"}${user.isMuted ? " - Muted" : ""}`}
                style={{
                  position: "relative",
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  background: user.color || "#38bdf8",
                  color: "#000",
                  fontWeight: 700,
                  fontSize: 11,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: isSpeaking
                    ? "0 0 0 2.5px #10b981, 0 0 12px rgba(16, 185, 129, 0.6)"
                    : "none",
                  transition: "all 0.15s ease",
                }}
              >
                {(user.displayName || "P").charAt(0).toUpperCase()}

                {user.isMuted && (
                  <span
                    style={{
                      position: "absolute",
                      bottom: -2,
                      right: -2,
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: "#ef4444",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff",
                      fontSize: 7,
                      border: "1.5px solid #0d1117",
                    }}
                  >
                    ✕
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Vertical divider */}
      <div style={{ width: 1, height: 24, background: tokens.border }} />

      {/* Right Controls: Mute, Deafen, Leave Call */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {/* Mute Button */}
        <button
          type="button"
          onClick={toggleMute}
          title={isMuted ? "Unmute Microphone (Hotkey: M)" : "Mute Microphone (Hotkey: M)"}
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            border: isMuted ? `1px solid ${tokens.dangerBorder}` : `1px solid ${tokens.border}`,
            background: isMuted ? tokens.dangerBg : tokens.surfaceMuted,
            color: isMuted ? tokens.danger : tokens.text,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          {isMuted ? (
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
              />
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
            </svg>
          ) : (
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
              />
            </svg>
          )}
        </button>

        {/* Deafen Button */}
        <button
          type="button"
          onClick={toggleDeafen}
          title={isDeafened ? "Undeafen Audio" : "Deafen Audio (Mute incoming voices)"}
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            border: isDeafened ? `1px solid ${tokens.amberBorder}` : `1px solid ${tokens.border}`,
            background: isDeafened ? tokens.amberBg : tokens.surfaceMuted,
            color: isDeafened ? tokens.amber : tokens.text,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
            />
          </svg>
        </button>

        {/* Leave Call Button */}
        <button
          type="button"
          onClick={leaveVoice}
          title="Disconnect from Voice Call"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            height: 34,
            padding: "0 12px",
            borderRadius: 10,
            border: "1px solid rgba(239, 68, 68, 0.6)",
            background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(239, 68, 68, 0.4)",
            transition: "all 0.15s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.opacity = "0.9";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.opacity = "1";
          }}
        >
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.684A1 1 0 008.279 3H5z"
            />
          </svg>
          <span>Leave</span>
        </button>
      </div>
    </div>
  );
};

export default VoiceDock;
