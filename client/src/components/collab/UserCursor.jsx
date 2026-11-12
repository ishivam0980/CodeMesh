import React from "react";

/**
 * Floating colored halo & collaborator name tag hovering on a node selected by a remote peer
 */
export const UserCursor = ({ collaborator }) => {
  if (!collaborator) return null;

  const { displayName, color } = collaborator;
  const badgeColor = color || "#58a6ff";

  return (
    <div
      style={{
        position: "absolute",
        inset: -6,
        borderRadius: 16,
        border: `2px solid ${badgeColor}`,
        boxShadow: `0 0 16px ${badgeColor}88, inset 0 0 10px ${badgeColor}22`,
        pointerEvents: "none",
        zIndex: 40,
        transition: "all 0.2s ease",
      }}
    >
      {/* Floating Name Tag */}
      <div
        style={{
          position: "absolute",
          top: -22,
          right: 0,
          background: badgeColor,
          color: "#000000",
          fontSize: 10,
          fontWeight: 800,
          fontFamily: "monospace",
          padding: "1px 6px",
          borderRadius: 4,
          whiteSpace: "nowrap",
          boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <span
          style={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: "#000000",
            display: "inline-block",
          }}
        />
        <span>{displayName}</span>
      </div>
    </div>
  );
};

export default UserCursor;
