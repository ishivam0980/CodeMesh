import React from "react";

/**
 * Small circular badge rendered on top-right of a node displaying its annotation count
 * When count === 0, reveals a subtle '+' note button when node is hovered.
 * @param {{ count: number, nodeId: string, onOpenAnnotations: (nodeId: string) => void }} props
 */
export const AnnotationBadge = ({ count = 0, nodeId, onOpenAnnotations, isDark = true }) => {
  const hasAnnotations = Boolean(count && count > 0);
  const idleBg = isDark ? "#0f172a" : "#ffffff";
  const idleBorder = isDark ? "rgba(255, 255, 255, 0.22)" : "#cbd5e1";

  return (
    <div
      className={hasAnnotations ? "" : "annotation-hover-badge"}
      onClick={(e) => {
        e.stopPropagation();
        if (onOpenAnnotations && nodeId) {
          onOpenAnnotations(nodeId);
        }
      }}
      title={hasAnnotations ? `${count} note${count > 1 ? "s" : ""} (click to open)` : "Add annotation note"}
      style={{
        position: "absolute",
        top: -9,
        right: -9,
        width: 20,
        height: 20,
        borderRadius: "50%",
        background: hasAnnotations ? "#d97706" : idleBg,
        color: hasAnnotations ? "#ffffff" : "#64748b",
        fontSize: hasAnnotations ? 10 : 12,
        fontWeight: 800,
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: hasAnnotations ? `2px solid ${isDark ? "#090d16" : "#ffffff"}` : `1px solid ${idleBorder}`,
        boxShadow: hasAnnotations ? "0 2px 8px rgba(217, 119, 6, 0.45)" : "0 2px 6px rgba(15, 23, 42, 0.15)",
        cursor: "pointer",
        zIndex: 35,
        userSelect: "none",
        opacity: hasAnnotations ? 1 : 0,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "scale(1.15)";
        if (!hasAnnotations) {
          e.currentTarget.style.borderColor = "#d97706";
          e.currentTarget.style.color = "#d97706";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "scale(1)";
        if (!hasAnnotations) {
          e.currentTarget.style.borderColor = idleBorder;
          e.currentTarget.style.color = "#64748b";
        }
      }}
    >
      {hasAnnotations ? (
        count
      ) : (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      )}
    </div>
  );
};

export default AnnotationBadge;
