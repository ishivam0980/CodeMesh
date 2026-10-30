import React from "react";
import MarkdownRenderer from "./MarkdownRenderer.jsx";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

export const ExplainTab = ({
  selectedNode,
  explanation,
  loading = false,
  error = null,
  onRefresh,
}) => {
  const { tokens } = useWorkspaceTheme();

  if (!selectedNode) {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          textAlign: "center",
          color: tokens.textMuted,
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
          userSelect: "none",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: tokens.blueBg,
            border: `1px solid ${tokens.blueBorder}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: tokens.blue,
            marginBottom: 14,
          }}
        >
          <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: tokens.text, marginBottom: 6 }}>
          No Node Selected
        </div>
        <div style={{ fontSize: 12, maxWidth: 230, lineHeight: 1.55, color: tokens.textMuted }}>
          Click any function, component, method, class, or file node in the AST graph to get an AI explanation.
        </div>
      </div>
    );
  }

  const nodeLabel = selectedNode.data?.label || selectedNode.id;
  const nodeType = selectedNode.data?.subtype || selectedNode.data?.type || selectedNode.type || "node";
  const filePath = selectedNode.data?.filePath || selectedNode.filePath || "";
  const lineStart = selectedNode.data?.lineStart ?? selectedNode.lineStart;
  const lineEnd = selectedNode.data?.lineEnd ?? selectedNode.lineEnd;

  const typeColor =
    nodeType === "component"
      ? tokens.teal
      : nodeType === "method"
      ? tokens.indigo
      : nodeType === "function"
      ? tokens.accentText
      : nodeType === "class"
      ? tokens.purple
      : tokens.blue;

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        overflow: "hidden",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
      }}
    >
      {/* ─── Node Header ─── */}
      <div
        style={{
          padding: "10px 14px",
          background: tokens.surfaceMuted,
          borderBottom: `1px solid ${tokens.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexShrink: 0,
        }}
      >
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            <span
              style={{
                fontSize: 9,
                fontWeight: 800,
                color: typeColor,
                background: `${typeColor}18`,
                border: `1px solid ${typeColor}40`,
                padding: "1px 5px",
                borderRadius: 4,
                textTransform: "uppercase",
                fontFamily: "monospace",
              }}
            >
              {nodeType}
            </span>
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: tokens.text,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
              title={nodeLabel}
            >
              {nodeLabel}
            </span>
          </div>

          {filePath && (
            <div
              style={{
                fontSize: 10,
                color: tokens.textMuted,
                fontFamily: "monospace",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
              title={filePath}
            >
              {filePath}
              {lineStart && lineEnd && ` (L${lineStart}-${lineEnd})`}
            </div>
          )}
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            style={{
              background: tokens.surface,
              border: `1px solid ${tokens.border}`,
              borderRadius: 7,
              color: tokens.textSecondary,
              padding: "4px 9px",
              fontSize: 11,
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
              flexShrink: 0,
            }}
            title="Re-analyze node with AI"
          >
            <svg
              className={loading ? "animate-spin" : ""}
              width="12"
              height="12"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Explain</span>
          </button>
        )}
      </div>

      {/* ─── Content Body ─── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px" }}>
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: "12px 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: tokens.blue, fontSize: 12, fontWeight: 600 }}>
              <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" />
              </svg>
              <span>Analyzing codebase...</span>
            </div>
            {[90, 100, 75, 85].map((w, idx) => (
              <div key={idx} style={{ width: `${w}%`, height: 12, borderRadius: 4, background: tokens.bgSubtle }} />
            ))}
          </div>
        ) : error ? (
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              background: tokens.dangerBg,
              border: `1px solid ${tokens.dangerBorder}`,
              color: tokens.danger,
              fontSize: 12,
              lineHeight: 1.5,
            }}
          >
            {error}
          </div>
        ) : (
          <MarkdownRenderer content={explanation} fontSize={13} />
        )}
      </div>
    </div>
  );
};

export default ExplainTab;
