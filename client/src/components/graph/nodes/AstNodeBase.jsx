import React from "react";
import { Handle, Position } from "reactflow";
import UserCursor from "../../collab/UserCursor.jsx";
import AnnotationBadge from "../../annotations/AnnotationBadge.jsx";
import { LIGHT_TOKENS, DARK_TOKENS } from "../../../utils/workspaceTheme.js";

/**
 * Shared performance-first AST node card wrapper (no per-node backdrop-filter blur
 * or `transition: all` so pan & zoom stay smooth at 60+ FPS).
 */
export const AstNodeBase = ({
  id,
  data,
  selected,
  accentColor,
  selectedBgLight,
  selectedBgDark,
  borderLight,
  borderDark,
  width = 214,
  children,
}) => {
  const isDark = Boolean(data?.isDark);
  const t = isDark ? DARK_TOKENS : LIGHT_TOKENS;
  const isLR = data?.direction === "LR";

  const targetPos = isLR ? Position.Left : Position.Top;
  const sourcePos = isLR ? Position.Right : Position.Bottom;

  const baseBg = isDark ? "#0f172a" : "#ffffff";
  const bg = selected ? (isDark ? selectedBgDark : selectedBgLight) : baseBg;
  const border = selected
    ? `2px solid ${accentColor}`
    : `1px solid ${isDark ? borderDark : borderLight}`;

  const shadow = selected
    ? `0 0 0 3px ${accentColor}26, 0 8px 20px rgba(15, 23, 42, ${isDark ? "0.5" : "0.12"})`
    : t.shadowSm;

  const handleStyle = {
    width: 7,
    height: 7,
    background: accentColor,
    border: `2px solid ${baseBg}`,
    borderRadius: "50%",
  };

  return (
    <div
      style={{
        position: "relative",
        width,
        borderRadius: 11,
        padding: "9px 11px",
        background: bg,
        border,
        boxShadow: shadow,
        cursor: "pointer",
        userSelect: "none",
      }}
    >
      <Handle type="target" position={targetPos} style={handleStyle} />

      {data.remoteSelector && <UserCursor collaborator={data.remoteSelector} />}

      <AnnotationBadge
        count={data.annotationCount}
        nodeId={id || data.id}
        onOpenAnnotations={data.onOpenAnnotations}
        isDark={isDark}
      />

      {children}

      <Handle type="source" position={sourcePos} style={handleStyle} />
    </div>
  );
};

export default AstNodeBase;
