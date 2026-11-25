import React, { useState, useRef, useCallback, useEffect } from "react";
import FileTreeSidebar from "./FileTreeSidebar.jsx";
import MobileWorkspaceBar from "./MobileWorkspaceBar.jsx";
import AIPanel from "../ai/AIPanel.jsx";
import { useViewport } from "../../hooks/useViewport.js";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

/**
 * Unified responsive workspace layout shell shared by GraphPage and RoomPage.
 * Supports independent Graph/Split/Code modes, independent resizable AI docking,
 * mobile vertical split view, collapsible File Tree, and Light/Dark themes.
 */
const WorkspaceShell = ({
  navbar,
  graphContent,
  renderEditorPane,
  files = [],
  activeFilePath = "",
  onSelectFile,
  selectedNode = null,
  metrics = { totalFunctions: 0, totalClasses: 0, totalFiles: 0 },
  aiProps = {},
  centerFooterSlot = null,
  rightFooterSlot = null,
  mobileRightSlot = null,
  overlays = null,
}) => {
  const { isMobile, isTablet, isLargeDesktop } = useViewport();
  const { tokens } = useWorkspaceTheme();

  // Desktop/Tablet layout states
  const [layoutMode, setLayoutMode] = useState("split"); // 'graph' | 'split' | 'code'
  const [splitPercent, setSplitPercent] = useState(52);
  const [showAIPanel, setShowAIPanel] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth >= 1024
  );
  const [aiPanelWidth, setAiPanelWidth] = useState(() =>
    typeof window !== "undefined" && window.innerWidth >= 1440 ? 25 : 28
  );
  const [showFilesSidebar, setShowFilesSidebar] = useState(() =>
    typeof window !== "undefined" && window.innerWidth >= 1440
  );

  // Mobile layout states
  const [mobileTab, setMobileTab] = useState("graph"); // 'graph' | 'split' | 'code' | 'ai'
  const [mobileSplitPercent, setMobileSplitPercent] = useState(46);

  // Divider dragging state
  const [dragTarget, setDragTarget] = useState(null); // null | 'split' | 'ai' | 'mobile-split'
  const containerRef = useRef(null);

  const getPointerCoords = (e) => ({
    x: e.touches?.[0]?.clientX ?? e.clientX,
    y: e.touches?.[0]?.clientY ?? e.clientY,
  });

  const handleDragMove = useCallback(
    (e) => {
      if (!dragTarget || !containerRef.current) return;
      const { x, y } = getPointerCoords(e);
      const rect = containerRef.current.getBoundingClientRect();

      if (dragTarget === "split" && x != null) {
        const availableWidth = showAIPanel ? rect.width * (1 - aiPanelWidth / 100) : rect.width;
        const pct = ((x - rect.left) / Math.max(availableWidth, 1)) * 100;
        setSplitPercent(Math.max(20, Math.min(80, pct)));
      } else if (dragTarget === "ai" && x != null) {
        const pct = ((rect.right - x) / Math.max(rect.width, 1)) * 100;
        setAiPanelWidth(Math.max(18, Math.min(55, pct)));
      } else if (dragTarget === "mobile-split" && y != null) {
        const pct = ((y - rect.top) / Math.max(rect.height, 1)) * 100;
        setMobileSplitPercent(Math.max(25, Math.min(72, pct)));
      }
    },
    [dragTarget, showAIPanel, aiPanelWidth]
  );

  const stopDrag = useCallback(() => setDragTarget(null), []);

  useEffect(() => {
    if (!dragTarget) return;
    window.addEventListener("mousemove", handleDragMove);
    window.addEventListener("mouseup", stopDrag);
    window.addEventListener("touchmove", handleDragMove, { passive: true });
    window.addEventListener("touchend", stopDrag);
    return () => {
      window.removeEventListener("mousemove", handleDragMove);
      window.removeEventListener("mouseup", stopDrag);
      window.removeEventListener("touchmove", handleDragMove);
      window.removeEventListener("touchend", stopDrag);
    };
  }, [dragTarget, handleDragMove, stopDrag]);

  const showGraph = isMobile
    ? mobileTab === "graph" || mobileTab === "split"
    : layoutMode === "graph" || layoutMode === "split";
  const showCode = isMobile
    ? mobileTab === "code" || mobileTab === "split"
    : layoutMode === "code" || layoutMode === "split";
  const showAI = isMobile ? mobileTab === "ai" : showAIPanel;

  const isDragging = Boolean(dragTarget);

  // Desktop percentage math: AI always gets `aiPanelWidth%`, main workspace shares the remaining width cleanly
  const mainAreaPct = showAI ? 100 - aiPanelWidth : 100;
  const graphWidthStyle = isMobile
    ? "100%"
    : layoutMode === "graph"
    ? `${mainAreaPct}%`
    : layoutMode === "code"
    ? "0%"
    : `${((splitPercent * mainAreaPct) / 100).toFixed(2)}%`;

  const codeWidthStyle = isMobile
    ? "100%"
    : layoutMode === "code"
    ? `${mainAreaPct}%`
    : layoutMode === "graph"
    ? "0%"
    : `${(((100 - splitPercent) * mainAreaPct) / 100).toFixed(2)}%`;

  const toggleFilesSidebar = () => setShowFilesSidebar((cur) => !cur);

  const layoutBtnStyle = (active) => ({
    padding: "3px 9px",
    borderRadius: 6,
    fontSize: 11,
    fontWeight: active ? 700 : 500,
    cursor: "pointer",
    border: active ? `1px solid ${tokens.blueBorder}` : `1px solid ${tokens.border}`,
    background: active ? tokens.blueBg : "transparent",
    color: active ? tokens.blue : tokens.textMuted,
    whiteSpace: "nowrap",
  });

  return (
    <div
      style={{
        height: "100dvh",
        width: "100%",
        background: tokens.bg,
        color: tokens.text,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
      }}
    >
      {overlays}
      {navbar}

      {/* Main Split Workspace */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          display: "flex",
          flexDirection: isMobile && mobileTab === "split" ? "column" : "row",
          position: "relative",
          overflow: "hidden",
          width: "100%",
          userSelect: isDragging ? "none" : "auto",
        }}
      >
        {/* Optional Mobile Slide-over File Explorer */}
        {isMobile && showFilesSidebar && showCode && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 55,
              display: "flex",
              background: "rgba(15, 23, 42, 0.35)",
            }}
            onClick={() => setShowFilesSidebar(false)}
          >
            <div onClick={(e) => e.stopPropagation()} style={{ height: "100%" }}>
              <FileTreeSidebar
                files={files}
                activeFilePath={activeFilePath}
                onSelectFile={(path) => {
                  onSelectFile?.(path);
                  setShowFilesSidebar(false);
                }}
                onClose={() => setShowFilesSidebar(false)}
              />
            </div>
          </div>
        )}

        {/* 1. Graph Pane */}
        <div
          style={{
            width: graphWidthStyle,
            height: isMobile && mobileTab === "split" ? `${mobileSplitPercent}%` : "100%",
            display: showGraph ? "block" : "none",
            position: "relative",
            overflow: "hidden",
            pointerEvents: isDragging ? "none" : "auto",
          }}
        >
          {graphContent}
        </div>

        {/* Mobile Vertical Split Divider */}
        {isMobile && mobileTab === "split" && (
          <div
            onMouseDown={() => setDragTarget("mobile-split")}
            onTouchStart={() => setDragTarget("mobile-split")}
            style={{
              height: 12,
              width: "100%",
              cursor: "row-resize",
              background: dragTarget === "mobile-split" ? tokens.blueBg : tokens.surfaceMuted,
              borderTop: `1px solid ${tokens.border}`,
              borderBottom: `1px solid ${tokens.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              zIndex: 25,
              touchAction: "none",
            }}
            title="Drag to resize Graph & Code"
          >
            <div
              style={{
                width: 36,
                height: 3,
                borderRadius: 999,
                background: dragTarget === "mobile-split" ? tokens.blue : tokens.borderStrong,
              }}
            />
          </div>
        )}

        {/* Desktop Graph <-> Code Divider */}
        {!isMobile && layoutMode === "split" && (
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              setDragTarget("split");
            }}
            onTouchStart={() => setDragTarget("split")}
            onDoubleClick={() => setSplitPercent(52)}
            title="Drag to resize (double-click to reset)"
            style={{
              width: 7,
              cursor: "col-resize",
              background: dragTarget === "split" ? tokens.dividerHover : tokens.surfaceMuted,
              borderLeft: `1px solid ${tokens.border}`,
              borderRight: `1px solid ${tokens.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              zIndex: 20,
              touchAction: "none",
            }}
          >
            <div
              style={{
                width: 2,
                height: 24,
                borderRadius: 2,
                background: dragTarget === "split" ? "#ffffff" : tokens.borderStrong,
              }}
            />
          </div>
        )}

        {/* 2. Code Editor + Optional Desktop File Tree */}
        <div
          style={{
            width: codeWidthStyle,
            height:
              isMobile && mobileTab === "split"
                ? `calc(${100 - mobileSplitPercent}% - 12px)`
                : "100%",
            display: showCode ? "flex" : "none",
            flexDirection: "row",
            background: tokens.editorBg,
            overflow: "hidden",
            position: "relative",
            pointerEvents: isDragging ? "none" : "auto",
          }}
        >
          {!isMobile && showFilesSidebar && (
            <FileTreeSidebar
              files={files}
              activeFilePath={activeFilePath}
              onSelectFile={onSelectFile}
              onClose={() => setShowFilesSidebar(false)}
            />
          )}

          <div
            style={{
              flex: 1,
              minWidth: 0,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {renderEditorPane?.({ showFilesSidebar, toggleFilesSidebar })}
          </div>
        </div>

        {/* Desktop AI Panel Divider (works in Graph+AI, Split+AI, AND Code+AI!) */}
        {!isMobile && showAI && (
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              setDragTarget("ai");
            }}
            onTouchStart={() => setDragTarget("ai")}
            onDoubleClick={() => setAiPanelWidth(28)}
            title="Drag to resize AI panel (double-click to reset)"
            style={{
              width: 7,
              cursor: "col-resize",
              background: dragTarget === "ai" ? tokens.dividerHover : tokens.surfaceMuted,
              borderLeft: `1px solid ${tokens.border}`,
              borderRight: `1px solid ${tokens.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              zIndex: 20,
              touchAction: "none",
            }}
          >
            <div
              style={{
                width: 2,
                height: 24,
                borderRadius: 2,
                background: dragTarget === "ai" ? "#ffffff" : tokens.borderStrong,
              }}
            />
          </div>
        )}

        {/* 3. AI Panel */}
        {showAI && (
          <div
            style={{
              width: isMobile ? "100%" : `${aiPanelWidth}%`,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              position: "relative",
              flexShrink: 0,
            }}
          >
            <AIPanel
              {...aiProps}
              selectedNode={selectedNode}
              onClose={() => (isMobile ? setMobileTab("graph") : setShowAIPanel(false))}
            />
          </div>
        )}
      </div>

      {/* Bottom Controls: Mobile Tab Bar or Desktop Footer */}
      {isMobile ? (
        <MobileWorkspaceBar
          mobileTab={mobileTab}
          onTabChange={setMobileTab}
          selectedNode={selectedNode}
          rightSlot={mobileRightSlot}
        />
      ) : (
        <footer
          style={{
            height: 38,
            background: tokens.surface,
            borderTop: `1px solid ${tokens.border}`,
            padding: "0 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 12,
            color: tokens.textMuted,
            userSelect: "none",
            flexShrink: 0,
            zIndex: 30,
          }}
        >
          {/* Left: Metrics */}
          <div style={{ display: "flex", alignItems: "center", gap: isLargeDesktop ? 18 : 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: tokens.accent }} />
              <span>Functions:</span>
              <strong style={{ color: tokens.text, fontFamily: "monospace" }}>
                {metrics.totalFunctions}
              </strong>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: tokens.purple }} />
              <span>Classes:</span>
              <strong style={{ color: tokens.text, fontFamily: "monospace" }}>
                {metrics.totalClasses}
              </strong>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: tokens.blue }} />
              <span>Files:</span>
              <strong style={{ color: tokens.text, fontFamily: "monospace" }}>
                {metrics.totalFiles}
              </strong>
            </div>
          </div>

          {/* Center Slot (hidden on tight tablets) */}
          {!isTablet && centerFooterSlot}

          {/* Right: Share + Layout + AI Toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {rightFooterSlot}
            {rightFooterSlot && (
              <div style={{ width: 1, height: 16, background: tokens.border }} />
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <button
                type="button"
                onClick={() => setLayoutMode("graph")}
                style={layoutBtnStyle(layoutMode === "graph")}
              >
                Graph
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode("split")}
                style={layoutBtnStyle(layoutMode === "split")}
              >
                Split
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode("code")}
                style={layoutBtnStyle(layoutMode === "code")}
              >
                Code
              </button>
              <button
                type="button"
                onClick={() => setShowAIPanel((cur) => !cur)}
                style={{
                  ...layoutBtnStyle(showAIPanel),
                  border: showAIPanel
                    ? `1px solid ${tokens.purpleBorder}`
                    : `1px solid ${tokens.border}`,
                  background: showAIPanel ? tokens.purpleBg : "transparent",
                  color: showAIPanel ? tokens.purple : tokens.textMuted,
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
                title="Toggle AI Assistant Panel (works with Graph, Split, and Code)"
              >
                <span>✨</span>
                <span>AI</span>
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

export default WorkspaceShell;
