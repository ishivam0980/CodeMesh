import React from "react";
import { useViewport } from "../../hooks/useViewport.js";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

export const PresenceBadges = ({ participants = [] }) => {
  const { isCompact } = useViewport();
  const { tokens } = useWorkspaceTheme();
  if (!participants || participants.length === 0) return null;

  const maxVisible = isCompact ? 3 : 5;
  const visible = participants.slice(0, maxVisible);
  const remainingCount = participants.length - maxVisible;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 4,
        background: tokens.surfaceMuted,
        border: `1px solid ${tokens.border}`,
        padding: "3px 8px",
        borderRadius: 999,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", marginLeft: 2 }}>
        {visible.map((p, idx) => {
          const initial = (p.displayName || "U").charAt(0).toUpperCase();
          const color = p.color || "#58a6ff";

          return (
            <div
              key={p.socketId || p.userId || idx}
              title={`${p.displayName}${p.isGuest ? " (Guest)" : ""}`}
              style={{
                width: 24,
                height: 24,
                borderRadius: "50%",
                background: color,
                color: "#000000",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                fontWeight: 800,
                border: `2px solid ${tokens.surface}`,
                marginLeft: idx === 0 ? 0 : -8,
                cursor: "pointer",
                transition: "transform 0.15s ease",
                boxShadow: `0 0 8px ${color}44`,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.2)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              {initial}
            </div>
          );
        })}

        {remainingCount > 0 && (
          <div
            title={`${remainingCount} more collaborators`}
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              background: "#30363d",
              color: "#e6edf3",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 10,
              fontWeight: 700,
              border: "2px solid #090d16",
              marginLeft: -8,
              cursor: "pointer",
            }}
          >
            +{remainingCount}
          </div>
        )}
      </div>

      {!isCompact && (
        <span style={{ fontSize: 11, fontWeight: 600, color: tokens.textMuted, marginLeft: 4 }}>
          {participants.length} online
        </span>
      )}
    </div>
  );
};

export default PresenceBadges;
