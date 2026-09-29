import React, { memo } from "react";
import AstNodeBase from "./AstNodeBase.jsx";

const ClassNode = ({ id, data, selected }) => {
  const isDark = Boolean(data?.isDark);
  const accent = isDark ? "#c084fc" : "#7c3aed";
  const lineRangeText =
    data.lineStart !== undefined && data.lineEnd !== undefined
      ? `L${data.lineStart}-${data.lineEnd}`
      : "";

  return (
    <AstNodeBase
      id={id}
      data={data}
      selected={selected}
      accentColor={accent}
      selectedBgLight="#faf5ff"
      selectedBgDark="rgba(168, 85, 247, 0.18)"
      borderLight="#d8b4fe"
      borderDark="rgba(168, 85, 247, 0.45)"
    >
      {/* Header: Badge + Class Name */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        <span
          style={{
            fontSize: 9,
            fontWeight: 700,
            fontFamily: "monospace",
            color: accent,
            background: isDark ? "rgba(168, 85, 247, 0.18)" : "#faf5ff",
            border: `1px solid ${isDark ? "rgba(168, 85, 247, 0.35)" : "#e9d5ff"}`,
            padding: "1px 5px",
            borderRadius: 4,
            flexShrink: 0,
            textTransform: "uppercase",
          }}
        >
          class
        </span>
        <span
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: isDark ? "#f8fafc" : "#0f172a",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontFamily: "'Fira Code', Consolas, monospace",
            flex: 1,
          }}
          title={data.label}
        >
          {data.label}
        </span>
        {data.methodCount > 0 && (
          <span
            title={`${data.methodCount} method${data.methodCount > 1 ? "s" : ""}`}
            style={{
              fontSize: 9,
              fontFamily: "monospace",
              color: isDark ? "#cbd5e1" : "#64748b",
              background: isDark ? "rgba(255,255,255,0.06)" : "#f1f5f9",
              padding: "1px 5px",
              borderRadius: 4,
              flexShrink: 0,
            }}
          >
            {data.methodCount}m
          </span>
        )}
      </div>

      {/* Subtitle: File & Lines */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: 6,
          fontSize: 10,
          color: isDark ? "#94a3b8" : "#64748b",
          fontFamily: "monospace",
        }}
      >
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            maxWidth: 118,
          }}
          title={data.filePath}
        >
          {data.filePath ? data.filePath.split("/").pop() : ""}
        </span>
        {lineRangeText && (
          <span
            style={{
              color: accent,
              background: isDark ? "rgba(192, 132, 252, 0.14)" : "#faf5ff",
              padding: "1px 4px",
              borderRadius: 3,
              fontSize: 9,
              flexShrink: 0,
            }}
          >
            {lineRangeText}
          </span>
        )}
      </div>
    </AstNodeBase>
  );
};

export default memo(ClassNode);
