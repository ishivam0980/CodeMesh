import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import ReactFlow, {
  MiniMap,
  Background,
  useNodesState,
  useEdgesState,
  useReactFlow,
  useStore,
} from "reactflow";
import "reactflow/dist/style.css";

import FunctionNode from "./nodes/FunctionNode.jsx";
import ClassNode from "./nodes/ClassNode.jsx";
import FileNode from "./nodes/FileNode.jsx";
import { transformGraphData } from "../../utils/graphTransform.js";
import { useViewport } from "../../hooks/useViewport.js";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

const nodeTypes = {
  function: FunctionNode,
  class: ClassNode,
  file: FileNode,
};

const SYMBOL_FILTERS = [
  { key: "file", badge: "FILE", label: "File", hint: "Source module with language & external package count", colorKey: "blue" },
  { key: "class", badge: "class", label: "Class", hint: "Class / data model with contained method count", colorKey: "purple" },
  { key: "component", badge: "< />", label: "Component", hint: "React JSX/TSX UI component", colorKey: "teal" },
  { key: "method", badge: "m()", label: "Method", hint: "Function scoped inside a class", colorKey: "indigo" },
  { key: "function", badge: "fn", label: "Function", hint: "Standalone function or async handler", colorKey: "accentText" },
  { key: "unused", badge: "○", label: "Unused", hint: "Function with 0 incoming internal calls", colorKey: "textMuted" },
];

const CodeGraphInner = ({
  rawNodes = [],
  rawEdges = [],
  onNodeSelect,
  focusNodeId,
  onNodeDrag,
  onNodeDragStop,
  remoteSelections = {},
  broadcastSelection,
  remoteNodePositions = {},
  annotations = {},
  onOpenAnnotations,
}) => {
  const { fitView, zoomTo, zoomIn, zoomOut, setCenter, getViewport } = useReactFlow();
  const d3Zoom = useStore((s) => s.d3Zoom);
  const { tokens } = useWorkspaceTheme();
  const { isDark } = tokens;
  const { isCompact, isMobile } = useViewport();

  // Calibrate smooth wheel & trackpad zoom curve without harsh step jumps
  useEffect(() => {
    if (!d3Zoom) return;
    d3Zoom.wheelDelta((event) => {
      if (event.ctrlKey) {
        // Trackpad pinch gesture
        return -event.deltaY * 0.008;
      }
      if (event.deltaMode === 1) {
        // Line-based wheel
        return -event.deltaY * 0.055;
      }
      // Smooth pixel trackpad vs stepped mouse wheel
      const absY = Math.abs(event.deltaY);
      if (absY < 45) {
        return -event.deltaY * 0.0042;
      }
      return -Math.sign(event.deltaY) * Math.min(0.22, absY * 0.0018);
    });
  }, [d3Zoom]);

  const [viewMode, setViewMode] = useState("all"); // 'all' | 'calls' | 'modules'
  const [layoutDir, setLayoutDir] = useState("TB"); // 'TB' | 'LR'
  const [activeTypeFilter, setActiveTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [showMinimap, setShowMinimap] = useState(false);
  const [showContains, setShowContains] = useState(() => rawNodes.length <= 45);
  const [collapsedFiles, setCollapsedFiles] = useState(() => new Set());
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [hudExpanded, setHudExpanded] = useState(true);
  const [showLegend, setShowLegend] = useState(false);

  const hasInitialFitRef = useRef(false);

  const toggleCollapseFile = useCallback((fileNodeId) => {
    setCollapsedFiles((prev) => {
      const next = new Set(prev);
      if (next.has(fileNodeId)) {
        next.delete(fileNodeId);
      } else {
        next.add(fileNodeId);
      }
      return next;
    });
  }, []);

  const fileNodeIds = useMemo(
    () => rawNodes.filter((n) => n.type === "file").map((n) => n.id),
    [rawNodes]
  );
  const allFilesCollapsed =
    fileNodeIds.length > 0 && collapsedFiles.size >= fileNodeIds.length;

  const toggleCollapseAll = useCallback(() => {
    setCollapsedFiles((prev) =>
      prev.size >= fileNodeIds.length ? new Set() : new Set(fileNodeIds)
    );
  }, [fileNodeIds]);

  // Compute layouted nodes & edges cleanly with 2D island packing
  const { layoutNodes, layoutEdges } = useMemo(() => {
    const { nodes: nextNodes, edges: nextEdges } = transformGraphData(
      rawNodes,
      rawEdges,
      layoutDir,
      viewMode,
      {
        collapsedFiles,
        showContains,
        isDark,
      }
    );
    return { layoutNodes: nextNodes, layoutEdges: nextEdges };
  }, [rawNodes, rawEdges, layoutDir, viewMode, collapsedFiles, showContains, isDark]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutEdges);

  useEffect(() => {
    setNodes(layoutNodes);
    setEdges(layoutEdges);
    const timer = setTimeout(() => {
      fitView({ duration: hasInitialFitRef.current ? 260 : 0, padding: 0.16 });
      hasInitialFitRef.current = true;
      const vp = getViewport();
      if (vp?.zoom) setZoomPercent(Math.round(vp.zoom * 100));
    }, 45);
    return () => clearTimeout(timer);
  }, [layoutNodes, layoutEdges, fitView, getViewport, setNodes, setEdges]);

  // Sync remote Yjs node dragging
  useEffect(() => {
    if (!remoteNodePositions || Object.keys(remoteNodePositions).length === 0) return;
    setNodes((currentNodes) =>
      currentNodes.map((n) => {
        const remotePos = remoteNodePositions[n.id];
        if (
          remotePos &&
          typeof remotePos.x === "number" &&
          typeof remotePos.y === "number" &&
          (Math.round(n.position.x) !== Math.round(remotePos.x) ||
            Math.round(n.position.y) !== Math.round(remotePos.y))
        ) {
          return { ...n, position: { x: remotePos.x, y: remotePos.y } };
        }
        return n;
      })
    );
  }, [remoteNodePositions, setNodes]);

  // Sync external node focus selection
  useEffect(() => {
    if (!focusNodeId) return;
    setNodes((currentNodes) =>
      currentNodes.map((n) => ({ ...n, selected: n.id === focusNodeId }))
    );
  }, [focusNodeId, setNodes]);

  // Dynamic edge highlighting
  const displayEdges = useMemo(() => {
    const activeId = hoveredNodeId || focusNodeId;
    if (!activeId) return edges;

    return edges.map((edge) => {
      const isConnected = edge.source === activeId || edge.target === activeId;
      const isCalls = edge.data?.type === "calls";
      const isImports = edge.data?.type === "imports";

      return {
        ...edge,
        animated: isConnected || isCalls,
        zIndex: isConnected ? 50 : 1,
        style: {
          ...edge.style,
          opacity: isConnected ? 1 : 0.14,
          strokeWidth: isConnected ? (isCalls ? 3.2 : 2.4) : edge.style.strokeWidth,
          stroke: isConnected
            ? isCalls
              ? tokens.blue
              : isImports
              ? tokens.amber
              : tokens.textMuted
            : edge.style.stroke,
        },
      };
    });
  }, [edges, hoveredNodeId, focusNodeId, tokens]);

  // Search + semantic symbol filter + remote collaborator cursors + annotation/collapse callbacks
  const displayNodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return nodes.map((n) => {
      const subtype = n.data?.subtype || n.type;
      const matchType =
        activeTypeFilter === "all" ||
        (activeTypeFilter === "unused"
          ? Boolean(n.data?.isUnused)
          : activeTypeFilter === "function"
          ? n.type === "function" && subtype === "function"
          : subtype === activeTypeFilter || n.type === activeTypeFilter);

      const matchSearch =
        !query ||
        (n.data?.label || "").toLowerCase().includes(query) ||
        (n.data?.filePath || "").toLowerCase().includes(query) ||
        (n.data?.parentClass || "").toLowerCase().includes(query);

      const isVisible = matchType && matchSearch;

      let remoteSelector = null;
      if (remoteSelections) {
        for (const peer of Object.values(remoteSelections)) {
          if (peer && peer.selectedNodeId === n.id) {
            remoteSelector = peer;
            break;
          }
        }
      }

      const annotationCount = annotations[n.id]?.length || 0;

      return {
        ...n,
        data: {
          ...n.data,
          remoteSelector,
          annotationCount,
          onOpenAnnotations,
          onToggleCollapse: toggleCollapseFile,
        },
        style: {
          ...n.style,
          opacity: isVisible ? 1 : 0.16,
          transition: "opacity 0.16s ease",
        },
      };
    });
  }, [
    nodes,
    activeTypeFilter,
    searchQuery,
    remoteSelections,
    annotations,
    onOpenAnnotations,
    toggleCollapseFile,
  ]);

  const handleNodeClick = useCallback(
    (event, node) => {
      setNodes((currentNodes) =>
        currentNodes.map((n) => ({ ...n, selected: n.id === node.id }))
      );
      broadcastSelection?.(node.id);
      onNodeSelect?.(node);
    },
    [onNodeSelect, broadcastSelection, setNodes]
  );

  const handleNodeDoubleClick = useCallback(
    (event, node) => {
      if (!node?.position) return;
      setCenter(node.position.x + 107, node.position.y + 36, {
        zoom: 1.12,
        duration: 320,
      });
    },
    [setCenter]
  );

  const handlePaneClick = useCallback(() => {
    setNodes((currentNodes) =>
      currentNodes.map((n) => ({ ...n, selected: false }))
    );
    setHoveredNodeId(null);
    broadcastSelection?.(null);
    onNodeSelect?.(null);
  }, [onNodeSelect, broadcastSelection, setNodes]);

  const pillSurface = {
    background: tokens.surfaceElevated,
    border: `1px solid ${tokens.border}`,
    borderRadius: 10,
    boxShadow: tokens.shadowMd,
    backdropFilter: "blur(10px)",
  };

  const viewBtnStyle = (mode) => ({
    padding: isCompact ? "5px 8px" : "5px 10px",
    borderRadius: 7,
    fontSize: 11,
    fontWeight: 600,
    cursor: "pointer",
    border: viewMode === mode ? `1px solid ${tokens.blueBorder}` : "1px solid transparent",
    background: viewMode === mode ? tokens.blueBg : "transparent",
    color: viewMode === mode ? tokens.blue : tokens.textMuted,
    whiteSpace: "nowrap",
  });

  const toolBtnStyle = {
    background: "transparent",
    border: "none",
    color: tokens.textMuted,
    padding: "5px 7px",
    borderRadius: 6,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 11,
    fontWeight: 600,
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        background: tokens.graphBg,
        overflow: "hidden",
        userSelect: "none",
      }}
    >
      <ReactFlow
        nodes={displayNodes}
        edges={displayEdges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onNodeDoubleClick={handleNodeDoubleClick}
        onNodeDrag={onNodeDrag}
        onNodeDragStop={onNodeDragStop}
        onNodeMouseEnter={(_, node) => setHoveredNodeId(node.id)}
        onNodeMouseLeave={() => setHoveredNodeId(null)}
        onPaneClick={handlePaneClick}
        onMove={(_, viewport) => {
          if (viewport?.zoom) setZoomPercent(Math.round(viewport.zoom * 100));
        }}
        fitView
        fitViewOptions={{ padding: 0.16 }}
        minZoom={0.08}
        maxZoom={2.8}
        zoomOnScroll={true}
        zoomOnPinch={true}
        zoomOnDoubleClick={false}
        panOnScroll={false}
        panActivationKeyCode={null}
        deleteKeyCode={null}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ type: "default" }}
      >
        <Background variant="dots" color={tokens.graphDots} gap={24} size={1.2} />

        {/* ─── Top Overlay HUD (compact & collapsible via tiny corner toggle) ─── */}
        <div
          style={{
            position: "absolute",
            top: isCompact ? 10 : 12,
            left: isCompact ? 10 : 12,
            right: isCompact ? 10 : 12,
            zIndex: 20,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 8,
            pointerEvents: "none",
          }}
        >
          {!hudExpanded ? (
            <button
              type="button"
              onClick={() => setHudExpanded(true)}
              title="Show graph controls & filters"
              style={{
                ...pillSurface,
                pointerEvents: "auto",
                height: 28,
                padding: "0 9px",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                cursor: "pointer",
                color: tokens.textSecondary,
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h10M4 18h6" />
              </svg>
              <span>{viewMode === "all" ? "All" : viewMode === "calls" ? "Calls" : "Modules"}</span>
              <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          ) : (
            <>
              {/* Left Toolbar */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 6,
                  pointerEvents: "auto",
                  maxWidth: "100%",
                }}
              >
            {/* View Mode Switcher */}
            <div style={{ ...pillSurface, display: "flex", alignItems: "center", gap: 2, padding: 3 }}>
              <button type="button" onClick={() => setViewMode("all")} style={viewBtnStyle("all")}>
                {isCompact ? "All" : "All Symbols"}
              </button>
              <button type="button" onClick={() => setViewMode("calls")} style={viewBtnStyle("calls")}>
                {isCompact ? "⚡ Calls" : "⚡ Call Flow"}
              </button>
              <button type="button" onClick={() => setViewMode("modules")} style={viewBtnStyle("modules")}>
                {isCompact ? "📦 Files" : "📦 Modules"}
              </button>
            </div>

            {/* Search pill (icon toggle on mobile, inline input on desktop) */}
            {!isCompact || searchOpen ? (
              <div
                style={{
                  ...pillSurface,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 9px",
                  height: 33,
                }}
              >
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke={tokens.textMuted} strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
                </svg>
                <input
                  type="text"
                  autoFocus={isCompact && searchOpen}
                  placeholder="Search symbol..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    fontSize: 12,
                    color: tokens.text,
                    width: isCompact ? 108 : 130,
                    fontFamily: "inherit",
                  }}
                />
                {(searchQuery || isCompact) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      if (isCompact) setSearchOpen(false);
                    }}
                    style={{ background: "transparent", border: "none", color: tokens.textMuted, cursor: "pointer", padding: 0, fontSize: 12 }}
                  >
                    ✕
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                title="Search AST symbols"
                style={{ ...pillSurface, ...toolBtnStyle, height: 33, width: 33 }}
              >
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke={tokens.textMuted} strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
                </svg>
              </button>
            )}

            {/* Quick Graph Controls + Legend Toggle */}
            <div style={{ ...pillSurface, display: "flex", alignItems: "center", gap: 2, padding: "2px 4px", height: 33 }}>
              <button
                type="button"
                onClick={() => setLayoutDir((d) => (d === "TB" ? "LR" : "TB"))}
                style={{ ...toolBtnStyle, fontFamily: "monospace", fontSize: 10, color: tokens.blue }}
                title="Switch graph direction (Top-Down vs Left-Right)"
              >
                {layoutDir === "TB" ? "↕ TB" : "↔ LR"}
              </button>

              {viewMode === "all" && !isCompact && (
                <>
                  <div style={{ width: 1, height: 15, background: tokens.border }} />
                  <button
                    type="button"
                    onClick={toggleCollapseAll}
                    style={{
                      ...toolBtnStyle,
                      fontSize: 10.5,
                      color: allFilesCollapsed ? tokens.accentText : tokens.textMuted,
                    }}
                    title={allFilesCollapsed ? "Expand all files" : "Collapse all files to module view"}
                  >
                    {allFilesCollapsed ? "Expand All" : "Collapse Files"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowContains((c) => !c)}
                    style={{
                      ...toolBtnStyle,
                      fontSize: 10.5,
                      color: showContains ? tokens.blue : tokens.textMuted,
                    }}
                    title="Show/hide structural File-contains-Symbol dashed lines"
                  >
                    {showContains ? "Wires: On" : "Wires: Off"}
                  </button>
                </>
              )}

              <div style={{ width: 1, height: 15, background: tokens.border }} />

              <button
                type="button"
                onClick={() => setShowLegend((s) => !s)}
                style={{
                  ...toolBtnStyle,
                  fontSize: 10.5,
                  color: showLegend ? tokens.accentText : tokens.textMuted,
                  background: showLegend ? tokens.accentBg : "transparent",
                }}
                title={showLegend ? "Hide Legend & Graph Options" : "Show Symbols Legend & Options"}
              >
                {isCompact ? "☰" : "Symbols ?"}
              </button>

              <div style={{ width: 1, height: 15, background: tokens.border }} />

              <button
                type="button"
                onClick={() => setHudExpanded(false)}
                title="Minimize top graph bar"
                style={{ ...toolBtnStyle, padding: "4px 5px" }}
              >
                <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                </svg>
              </button>
            </div>
          </div>

          {/* Right / Collapsible Semantic Legend & Mobile Extra Options */}
          {showLegend && (
            <div
              style={{
                ...pillSurface,
                padding: isCompact ? "8px 10px" : "6px 10px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
                pointerEvents: "auto",
                maxWidth: isCompact ? "100%" : "min(560px, 100%)",
              }}
            >
              {/* Mobile extra graph toggles inside drawer */}
              {isCompact && viewMode === "all" && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", paddingBottom: 6, borderBottom: `1px solid ${tokens.border}` }}>
                  <button
                    type="button"
                    onClick={toggleCollapseAll}
                    style={{
                      padding: "3px 8px",
                      borderRadius: 6,
                      border: `1px solid ${tokens.border}`,
                      background: allFilesCollapsed ? tokens.accentBg : tokens.surfaceMuted,
                      color: allFilesCollapsed ? tokens.accentText : tokens.textSecondary,
                      fontSize: 10.5,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {allFilesCollapsed ? "Expand All Files" : "Collapse All Files"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowContains((c) => !c)}
                    style={{
                      padding: "3px 8px",
                      borderRadius: 6,
                      border: `1px solid ${tokens.border}`,
                      background: showContains ? tokens.blueBg : tokens.surfaceMuted,
                      color: showContains ? tokens.blue : tokens.textSecondary,
                      fontSize: 10.5,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {showContains ? "Structural Wires: On" : "Structural Wires: Off"}
                  </button>
                </div>
              )}

              {/* Clickable AST Symbol Filters */}
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 5 }}>
                {SYMBOL_FILTERS.map((sym) => {
                  const isActive = activeTypeFilter === sym.key;
                  const c = tokens[sym.colorKey] || tokens.textMuted;
                  return (
                    <button
                      key={sym.key}
                      type="button"
                      onClick={() => setActiveTypeFilter((cur) => (cur === sym.key ? "all" : sym.key))}
                      title={`${sym.hint} (Click to filter)`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "3px 7px",
                        borderRadius: 6,
                        fontSize: 10.5,
                        fontWeight: isActive ? 700 : 500,
                        cursor: "pointer",
                        border: isActive ? `1px solid ${c}` : `1px solid ${tokens.border}`,
                        background: isActive ? `${c}1f` : tokens.surfaceMuted,
                        color: isActive ? c : tokens.textSecondary,
                      }}
                    >
                      <span style={{ fontFamily: "monospace", fontSize: 9, fontWeight: 800, color: c }}>
                        {sym.badge}
                      </span>
                      <span>{sym.label}</span>
                    </button>
                  );
                })}

                <div style={{ width: 1, height: 14, background: tokens.border, margin: "0 2px" }} />

                {/* Edge Key */}
                <span
                  title="Solid arrow: function A directly calls B"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, color: tokens.blue, fontWeight: 600 }}
                >
                  <span style={{ width: 12, height: 2, background: tokens.blue, display: "inline-block" }} />
                  Calls
                </span>
                <span
                  title="Dashed amber arrow: file imports module"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, color: tokens.amber, fontWeight: 600 }}
                >
                  <span style={{ width: 12, height: 0, borderTop: `1.5px dashed ${tokens.amber}`, display: "inline-block" }} />
                  Imports
                </span>
                {showContains && !isMobile && (
                  <span
                    title="Fine dotted line: parent file/class contains child symbol"
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, color: tokens.textMuted }}
                  >
                    <span style={{ width: 10, height: 0, borderTop: `1.5px dotted ${tokens.textMuted}`, display: "inline-block" }} />
                    Contains
                  </span>
                )}
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* ─── Floating Bottom-Left Smooth Zoom Dock ─── */}
        <div
          style={{
            position: "absolute",
            bottom: 12,
            left: 12,
            zIndex: 20,
            ...pillSurface,
            display: "flex",
            alignItems: "center",
            gap: 2,
            padding: "3px 5px",
          }}
        >
          <button
            type="button"
            onClick={() => zoomOut({ duration: 200 })}
            style={toolBtnStyle}
            title="Zoom Out"
          >
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => zoomTo(1, { duration: 240 })}
            style={{
              ...toolBtnStyle,
              fontFamily: "monospace",
              fontSize: 10.5,
              color: tokens.text,
              minWidth: 40,
            }}
            title="Reset zoom to 100%"
          >
            {zoomPercent}%
          </button>

          <button
            type="button"
            onClick={() => zoomIn({ duration: 200 })}
            style={toolBtnStyle}
            title="Zoom In"
          >
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </button>

          <div style={{ width: 1, height: 15, background: tokens.border }} />

          <button
            type="button"
            onClick={() => fitView({ duration: 260, padding: 0.16 })}
            style={toolBtnStyle}
            title="Fit Graph to Screen"
          >
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
          </button>

          {!isCompact && (
            <button
              type="button"
              onClick={() => setShowMinimap((m) => !m)}
              style={{
                ...toolBtnStyle,
                color: showMinimap ? tokens.blue : tokens.textMuted,
              }}
              title={showMinimap ? "Hide Minimap" : "Show Minimap"}
            >
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <rect x="13" y="13" width="6" height="6" rx="1" fill={showMinimap ? tokens.blue : "none"} />
              </svg>
            </button>
          )}
        </div>

        {/* Optional MiniMap */}
        {showMinimap && (
          <MiniMap
            style={{
              position: "absolute",
              bottom: 12,
              right: 12,
              background: tokens.surfaceElevated,
              border: `1px solid ${tokens.border}`,
              borderRadius: 10,
              boxShadow: tokens.shadowMd,
            }}
            nodeColor={(n) => {
              if (n.type === "function") return tokens.accent;
              if (n.type === "class") return tokens.purple;
              return tokens.blue;
            }}
            maskColor={isDark ? "rgba(9, 13, 22, 0.78)" : "rgba(248, 250, 252, 0.78)"}
          />
        )}
      </ReactFlow>
    </div>
  );
};

export const CodeGraph = ({
  rawNodes = [],
  rawEdges = [],
  initialNodes = [],
  initialEdges = [],
  onNodeSelect,
  focusNodeId,
  onNodeDrag,
  onNodeDragStop,
  remoteSelections,
  broadcastSelection,
  remoteNodePositions,
  annotations = {},
  onOpenAnnotations,
}) => {
  const nodesToUse = rawNodes.length > 0 ? rawNodes : initialNodes;
  const edgesToUse = rawEdges.length > 0 ? rawEdges : initialEdges;

  return (
    <CodeGraphInner
      rawNodes={nodesToUse}
      rawEdges={edgesToUse}
      onNodeSelect={onNodeSelect}
      focusNodeId={focusNodeId}
      onNodeDrag={onNodeDrag}
      onNodeDragStop={onNodeDragStop}
      remoteSelections={remoteSelections}
      broadcastSelection={broadcastSelection}
      remoteNodePositions={remoteNodePositions}
      annotations={annotations}
      onOpenAnnotations={onOpenAnnotations}
    />
  );
};

export default CodeGraph;
