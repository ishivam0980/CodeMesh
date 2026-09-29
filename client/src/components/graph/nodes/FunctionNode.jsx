import React, { memo } from "react";
import AstNodeBase from "./AstNodeBase.jsx";

const SUBTYPE_STYLE = {
  component: {
    badge: "< />",
    title: "React JSX/TSX Component",
    accentLight: "#0d9488",
    accentDark: "#2dd4bf",
    bgLight: "#f0fdfa",
    bgDark: "rgba(45, 212, 191, 0.16)",
    borderLight: "#99f6e4",
    borderDark: "rgba(45, 212, 191, 0.45)",
  },
  method: {
    badge: "m()",
    title: "Class Method",
    accentLight: "#4f46e5",
    accentDark: "#818cf8",
    bgLight: "#eef2ff",
    bgDark: "rgba(129, 140, 248, 0.16)",
    borderLight: "#c7d2fe",
    borderDark: "rgba(129, 140, 248, 0.45)",
  },
  function: {
    badge: "fn",
    title: "Function",
    accentLight: "#059669",
    accentDark: "#10b981",
    bgLight: "#f0fdf4",
    bgDark: "rgba(16, 185, 129, 0.16)",
    borderLight: "#bbf7d0",
    borderDark: "rgba(16, 185, 129, 0.42)",
  },
};

const FunctionNode = ({ id, data, selected }) => {
  const isDark = Boolean(data?.isDark);
  const subtype = SUBTYPE_STYLE[data?.subtype] ? data.subtype : "function";
  const meta = SUBTYPE_STYLE[subtype];

  const accent = isDark ? meta.accentDark : meta.accentLight;
  const lineRangeText =
    data.lineStart !== undefined && data.lineEnd !== undefined
      ? `L${data.lineStart}-${data.lineEnd}`
      : "";

  const subLabel =
    subtype === "method" && data.parentClass
      ? `${data.parentClass}`
      : data.filePath
      ? data.filePath.split("/").pop()
      : "";

  return (
    <AstNodeBase
      id={id}
      data={data}
      selected={selected}
      accentColor={accent}
      selectedBgLight={meta.bgLight}
      selectedBgDark={meta.bgDark}
      borderLight={meta.borderLight}
      borderDark={meta.borderDark}
    >
      {/* Header Row */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        <span
          title={meta.title}
          style={{
            fontSize: 9,
            fontWeight: 700,
            fontFamily: "monospace",
            color: accent,
            background: isDark ? meta.bgDark : meta.bgLight,
            border: `1px solid ${isDark ? meta.borderDark : meta.borderLight}`,
            padding: "1px 5px",
            borderRadius: 4,
            flexShrink: 0,
          }}
        >
          {meta.badge}
        </span>

        {data.isAsync && (
          <span
            title="Async function"
            style={{
              fontSize: 8.5,
              fontWeight: 700,
              fontFamily: "monospace",
              color: isDark ? "#fbbf24" : "#b45309",
              background: isDark ? "rgba(245, 158, 11, 0.14)" : "#fffbeb",
              border: `1px solid ${isDark ? "rgba(245, 158, 11, 0.35)" : "#fde68a"}`,
              padding: "0px 4px",
              borderRadius: 3,
              flexShrink: 0,
            }}
          >
            async
          </span>
        )}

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

        {data.isHub && (
          <span
            title={`High-traffic hub (${(data.inDegree || 0) + (data.outDegree || 0)} links)`}
            style={{ fontSize: 10, flexShrink: 0 }}
          >
            ⚡
          </span>
        )}
      </div>

      {/* Footer Row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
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
            maxWidth: 112,
          }}
          title={data.parentClass ? `${data.parentClass} · ${data.filePath}` : data.filePath}
        >
          {subLabel}
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
          {data.isUnused && (
            <span
              title="No incoming internal calls detected"
              style={{
                color: isDark ? "#94a3b8" : "#64748b",
                background: isDark ? "rgba(148, 163, 184, 0.12)" : "#f1f5f9",
                border: `1px solid ${isDark ? "rgba(148, 163, 184, 0.25)" : "#e2e8f0"}`,
                padding: "0px 4px",
                borderRadius: 3,
                fontSize: 8.5,
              }}
            >
              unused
            </span>
          )}
          {lineRangeText && (
            <span
              style={{
                color: accent,
                background: isDark ? meta.bgDark : meta.bgLight,
                padding: "1px 4px",
                borderRadius: 3,
                fontSize: 9,
              }}
            >
              {lineRangeText}
            </span>
          )}
        </div>
      </div>
    </AstNodeBase>
  );
};

export default memo(FunctionNode);
