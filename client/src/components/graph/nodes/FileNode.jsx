import React, { memo } from "react";
import AstNodeBase from "./AstNodeBase.jsx";

const LANG_COLORS = {
  js: { light: "#ca8a04", dark: "#facc15" },
  mjs: { light: "#ca8a04", dark: "#facc15" },
  cjs: { light: "#ca8a04", dark: "#facc15" },
  ts: { light: "#2563eb", dark: "#60a5fa" },
  jsx: { light: "#0d9488", dark: "#2dd4bf" },
  tsx: { light: "#0d9488", dark: "#2dd4bf" },
  py: { light: "#059669", dark: "#34d399" },
};

const FileNode = ({ id, data, selected }) => {
  const isDark = Boolean(data?.isDark);
  const accent = isDark ? "#38bdf8" : "#2563eb";
  const langKey = (data.language || "").toLowerCase();
  const langColor = LANG_COLORS[langKey]?.[isDark ? "dark" : "light"] || accent;

  const lineCountText = data.lineEnd ? `${data.lineEnd}L` : "";
  const memberCount = data.memberCount || 0;
  const externalCount = data.externalDeps?.length || 0;
  const isCollapsed = Boolean(data.isCollapsed);

  return (
    <AstNodeBase
      id={id}
      data={data}
      selected={selected}
      accentColor={accent}
      selectedBgLight="#eff6ff"
      selectedBgDark="rgba(56, 189, 248, 0.16)"
      borderLight="#bfdbfe"
      borderDark="rgba(56, 189, 248, 0.45)"
      width={214}
    >
      {/* Header: Language pill + File Name + Collapse toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        <span
          style={{
            fontSize: 8.5,
            fontWeight: 800,
            fontFamily: "monospace",
            color: langColor,
            background: isDark ? "rgba(56, 189, 248, 0.12)" : "#eff6ff",
            border: `1px solid ${isDark ? "rgba(56, 189, 248, 0.3)" : "#bfdbfe"}`,
            padding: "1px 5px",
            borderRadius: 4,
            textTransform: "uppercase",
            flexShrink: 0,
          }}
        >
          {langKey || "FILE"}
        </span>

        <span
          style={{
            fontSize: 12.5,
            fontWeight: 700,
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

        {memberCount > 0 && data.onToggleCollapse && (
          <button
            type="button"
            className="nodrag"
            onClick={(e) => {
              e.stopPropagation();
              data.onToggleCollapse(id);
            }}
            title={
              isCollapsed
                ? `Expand ${memberCount} symbol${memberCount > 1 ? "s" : ""} in file`
                : `Collapse ${memberCount} symbol${memberCount > 1 ? "s" : ""} in file`
            }
            style={{
              border: `1px solid ${isDark ? "rgba(56, 189, 248, 0.35)" : "#bfdbfe"}`,
              background: isCollapsed
                ? accent
                : isDark
                ? "rgba(56, 189, 248, 0.12)"
                : "#eff6ff",
              color: isCollapsed ? "#ffffff" : accent,
              borderRadius: 5,
              padding: "1px 5px",
              fontSize: 9,
              fontWeight: 700,
              fontFamily: "monospace",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            {isCollapsed ? `+${memberCount}` : `−${memberCount}`}
          </button>
        )}
      </div>

      {/* Subtitle: Path + external deps + lines */}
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
          title={data.filePath}
        >
          {data.filePath}
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
          {externalCount > 0 && (
            <span
              title={`External imports: ${data.externalDeps.join(", ")}`}
              style={{
                color: isDark ? "#fbbf24" : "#b45309",
                background: isDark ? "rgba(245, 158, 11, 0.14)" : "#fffbeb",
                border: `1px solid ${isDark ? "rgba(245, 158, 11, 0.3)" : "#fde68a"}`,
                padding: "0px 4px",
                borderRadius: 3,
                fontSize: 8.5,
              }}
            >
              {externalCount}pkg
            </span>
          )}
          {lineCountText && (
            <span
              style={{
                color: accent,
                background: isDark ? "rgba(56, 189, 248, 0.12)" : "#eff6ff",
                padding: "1px 4px",
                borderRadius: 3,
                fontSize: 9,
              }}
            >
              {lineCountText}
            </span>
          )}
        </div>
      </div>
    </AstNodeBase>
  );
};

export default memo(FileNode);
