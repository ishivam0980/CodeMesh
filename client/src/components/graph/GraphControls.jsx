import React from "react";
import { useReactFlow } from "reactflow";

const GraphControls = ({ showMinimap, onToggleMinimap, activeFilter, onFilterChange }) => {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  const btnStyle = {
    background: "transparent",
    border: "none",
    color: "#94a3b8",
    padding: "6px 8px",
    borderRadius: 6,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    transition: "all 0.15s ease",
  };

  const filterBtnStyle = (type) => ({
    ...btnStyle,
    padding: "4px 8px",
    fontSize: 11,
    fontWeight: 600,
    background: activeFilter === type ? "rgba(56, 189, 248, 0.15)" : "transparent",
    color: activeFilter === type ? "#38bdf8" : "#64748b",
    border: activeFilter === type ? "1px solid rgba(56, 189, 248, 0.3)" : "1px solid transparent",
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 4,
        background: "rgba(15, 23, 42, 0.85)",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        borderRadius: 10,
        padding: 4,
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
        backdropFilter: "blur(12px)",
        userSelect: "none",
      }}
    >
      {/* Zoom In */}
      <button
        type="button"
        onClick={() => zoomIn({ duration: 250 })}
        title="Zoom In"
        style={btnStyle}
        onMouseEnter={(e) => { e.currentTarget.style.color = "#f8fafc"; e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.background = "transparent"; }}
      >
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </button>

      {/* Zoom Out */}
      <button
        type="button"
        onClick={() => zoomOut({ duration: 250 })}
        title="Zoom Out"
        style={btnStyle}
        onMouseEnter={(e) => { e.currentTarget.style.color = "#f8fafc"; e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.background = "transparent"; }}
      >
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
        </svg>
      </button>

      {/* Fit View */}
      <button
        type="button"
        onClick={() => fitView({ duration: 350, padding: 0.2 })}
        title="Fit Entire Graph"
        style={btnStyle}
        onMouseEnter={(e) => { e.currentTarget.style.color = "#f8fafc"; e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.background = "transparent"; }}
      >
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
          />
        </svg>
      </button>

      <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.1)", margin: "0 2px" }} />

      {/* Filter Tabs */}
      <button
        type="button"
        onClick={() => onFilterChange && onFilterChange("all")}
        style={filterBtnStyle("all")}
        title="Show all nodes"
      >
        All
      </button>
      <button
        type="button"
        onClick={() => onFilterChange && onFilterChange("function")}
        style={filterBtnStyle("function")}
        title="Highlight functions"
      >
        Functions
      </button>
      <button
        type="button"
        onClick={() => onFilterChange && onFilterChange("class")}
        style={filterBtnStyle("class")}
        title="Highlight classes"
      >
        Classes
      </button>
      <button
        type="button"
        onClick={() => onFilterChange && onFilterChange("file")}
        style={filterBtnStyle("file")}
        title="Highlight files"
      >
        Files
      </button>

      <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.1)", margin: "0 2px" }} />

      {/* Minimap Toggle */}
      <button
        type="button"
        onClick={onToggleMinimap}
        title={showMinimap ? "Hide Minimap" : "Show Minimap"}
        style={{
          ...btnStyle,
          color: showMinimap ? "#38bdf8" : "#64748b",
          background: showMinimap ? "rgba(56, 189, 248, 0.12)" : "transparent",
        }}
      >
        <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="13" y="13" width="6" height="6" rx="1" fill={showMinimap ? "#38bdf8" : "currentColor"} />
        </svg>
      </button>
    </div>
  );
};

export default GraphControls;
