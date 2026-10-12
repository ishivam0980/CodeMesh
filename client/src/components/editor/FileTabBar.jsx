import React from "react";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

const getFileName = (filePath = "") => {
  return filePath.replace(/\\/g, "/").split("/").pop() || filePath;
};

const getFileMeta = (filePath = "") => {
  const ext = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  if (ext === ".js" || ext === ".mjs" || ext === ".cjs") {
    return { color: "#eab308", label: "JS" };
  }
  if (ext === ".ts") {
    return { color: "#3b82f6", label: "TS" };
  }
  if (ext === ".jsx" || ext === ".tsx") {
    return { color: "#0d9488", label: "REACT" };
  }
  if (ext === ".py") {
    return { color: "#10b981", label: "PY" };
  }
  return { color: "#64748b", label: "TXT" };
};

const FileTabBar = ({
  files = [],
  activeFilePath = "",
  onSwitchFile,
  onSyncGraph,
  isSyncing = false,
  showFilesSidebar = false,
  onToggleFilesSidebar,
}) => {
  const { tokens } = useWorkspaceTheme();

  if (!files || files.length === 0) {
    return (
      <div
        style={{
          height: 38,
          background: tokens.surfaceMuted,
          borderBottom: `1px solid ${tokens.border}`,
          padding: "0 12px",
          display: "flex",
          alignItems: "center",
          fontSize: 12,
          color: tokens.textMuted,
        }}
      >
        No open files
      </div>
    );
  }

  return (
    <div
      style={{
        height: 38,
        background: tokens.surfaceMuted,
        borderBottom: `1px solid ${tokens.border}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        userSelect: "none",
        zIndex: 10,
        paddingRight: 8,
        flexShrink: 0,
      }}
    >
      {onToggleFilesSidebar && (
        <button
          type="button"
          onClick={onToggleFilesSidebar}
          title={showFilesSidebar ? "Hide File Explorer" : "Browse All Files"}
          style={{
            height: "100%",
            padding: "0 10px",
            border: "none",
            borderRight: `1px solid ${tokens.border}`,
            background: showFilesSidebar ? tokens.blueBg : "transparent",
            color: showFilesSidebar ? tokens.blue : tokens.textMuted,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11,
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <span>{files.length}</span>
        </button>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "stretch",
          height: "100%",
          overflowX: "auto",
          overflowY: "hidden",
          flex: 1,
        }}
      >
        {files.map((file) => {
          const isActive = file.path === activeFilePath;
          const fileName = getFileName(file.path);
          const meta = getFileMeta(file.path);

          return (
            <button
              key={file.path}
              type="button"
              onClick={() => onSwitchFile && onSwitchFile(file.path)}
              title={file.path}
              style={{
                height: "100%",
                padding: "0 13px",
                display: "flex",
                alignItems: "center",
                gap: 7,
                fontSize: 11.5,
                fontFamily: "'Fira Code', Consolas, monospace",
                cursor: "pointer",
                border: "none",
                borderRight: `1px solid ${tokens.border}`,
                borderBottom: isActive ? `2px solid ${tokens.blue}` : "2px solid transparent",
                background: isActive ? tokens.surface : "transparent",
                color: isActive ? tokens.text : tokens.textMuted,
                fontWeight: isActive ? 600 : 400,
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: meta.color,
                  display: "inline-block",
                  flexShrink: 0,
                }}
              />
              <span style={{ maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {fileName}
              </span>
            </button>
          );
        })}
      </div>

      {onSyncGraph && (
        <button
          type="button"
          onClick={onSyncGraph}
          disabled={isSyncing}
          title="Re-parse AST graph and update RAG vector store for this file (Ctrl + S)"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            padding: "0 10px",
            background: tokens.blueBg,
            border: `1px solid ${tokens.blueBorder}`,
            borderRadius: 6,
            color: tokens.blue,
            fontSize: 11,
            fontWeight: 600,
            cursor: isSyncing ? "not-allowed" : "pointer",
            flexShrink: 0,
            height: 26,
            marginLeft: 8,
          }}
        >
          <svg
            className={isSyncing ? "animate-spin" : ""}
            width="12"
            height="12"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.4"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>{isSyncing ? "Syncing..." : "Sync Graph"}</span>
        </button>
      )}
    </div>
  );
};

export default FileTabBar;
