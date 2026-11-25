import React, { useState, useMemo } from "react";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

const getFileColor = (filePath = "") => {
  const ext = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  if (ext === ".js" || ext === ".mjs" || ext === ".cjs") return "#eab308";
  if (ext === ".ts") return "#3b82f6";
  if (ext === ".jsx" || ext === ".tsx") return "#0d9488";
  if (ext === ".py") return "#10b981";
  return "#64748b";
};

/**
 * Collapsible repository file browser grouped by folder for navigating 30+ files cleanly.
 */
const FileTreeSidebar = ({
  files = [],
  activeFilePath = "",
  onSelectFile,
  onClose,
}) => {
  const { tokens } = useWorkspaceTheme();
  const [filter, setFilter] = useState("");

  const groupedFiles = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = q
      ? files.filter((f) => (f.path || "").toLowerCase().includes(q))
      : files;

    const groups = new Map();
    for (const file of list) {
      const normalized = (file.path || "").replace(/\\/g, "/");
      const lastSlash = normalized.lastIndexOf("/");
      const dir = lastSlash > 0 ? normalized.slice(0, lastSlash) : "/";
      const name = lastSlash >= 0 ? normalized.slice(lastSlash + 1) : normalized;
      if (!groups.has(dir)) groups.set(dir, []);
      groups.get(dir).push({ ...file, name });
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [files, filter]);

  return (
    <aside
      style={{
        width: 224,
        height: "100%",
        background: tokens.surface,
        borderRight: `1px solid ${tokens.border}`,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        overflow: "hidden",
        userSelect: "none",
      }}
    >
      <div
        style={{
          height: 38,
          padding: "0 10px",
          borderBottom: `1px solid ${tokens.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: tokens.surfaceMuted,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: tokens.textMuted,
          }}
        >
          Files ({files.length})
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Hide File Explorer"
            style={{
              background: "transparent",
              border: "none",
              color: tokens.textMuted,
              cursor: "pointer",
              padding: 3,
              fontSize: 13,
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Quick filter */}
      <div style={{ padding: "8px 8px 6px" }}>
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter files..."
          style={{
            width: "100%",
            padding: "5px 8px",
            borderRadius: 7,
            border: `1px solid ${tokens.border}`,
            background: tokens.bgSubtle,
            color: tokens.text,
            fontSize: 11.5,
            outline: "none",
            boxSizing: "border-box",
          }}
        />
      </div>

      {/* File groups */}
      <div style={{ flex: 1, overflowY: "auto", padding: "2px 6px 12px" }}>
        {groupedFiles.length === 0 ? (
          <div style={{ fontSize: 11, color: tokens.textMuted, padding: "12px 6px", textAlign: "center" }}>
            No matching files
          </div>
        ) : (
          groupedFiles.map(([dir, items]) => (
            <div key={dir} style={{ marginBottom: 8 }}>
              <div
                style={{
                  fontSize: 10,
                  fontFamily: "monospace",
                  fontWeight: 600,
                  color: tokens.textFaint,
                  padding: "3px 6px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
                title={dir}
              >
                {dir}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {items.map((file) => {
                  const isActive = file.path === activeFilePath;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => onSelectFile?.(file.path)}
                      title={file.path}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                        padding: "5px 8px",
                        borderRadius: 6,
                        border: "none",
                        background: isActive ? tokens.blueBg : "transparent",
                        color: isActive ? tokens.blue : tokens.textSecondary,
                        fontWeight: isActive ? 700 : 500,
                        fontSize: 11.5,
                        fontFamily: "'Fira Code', Consolas, monospace",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: getFileColor(file.path),
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {file.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};

export default FileTreeSidebar;
