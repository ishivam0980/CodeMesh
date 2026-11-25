import React from "react";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

/**
 * Mobile bottom navigation bar supporting Graph, Vertical Split, Code, and AI tabs,
 * plus selected-node quick actions and Share slot.
 */
const MobileWorkspaceBar = ({
  mobileTab,
  onTabChange,
  selectedNode = null,
  rightSlot = null,
}) => {
  const { tokens } = useWorkspaceTheme();

  const tabs = [
    { key: "graph", label: "Graph", icon: "◈" },
    { key: "split", label: "Split", icon: "⊟" },
    { key: "code", label: "Code", icon: "</>" },
    { key: "ai", label: "AI", icon: "✨" },
  ];

  const selectedLabel = selectedNode?.data?.label || selectedNode?.id || "";

  return (
    <>
      {/* Selected node quick-action pill when browsing Graph on mobile */}
      {mobileTab === "graph" && selectedNode && (
        <div
          style={{
            position: "fixed",
            bottom: 66,
            left: 12,
            zIndex: 45,
            maxWidth: "calc(100vw - 115px)",
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 10px",
            borderRadius: 12,
            background: tokens.surfaceElevated,
            border: `1px solid ${tokens.blueBorder}`,
            backdropFilter: "blur(12px)",
            boxShadow: tokens.shadowMd,
          }}
        >
          <span
            style={{
              fontFamily: "monospace",
              fontSize: 11,
              fontWeight: 700,
              color: tokens.text,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {selectedLabel}
          </span>
          <button
            type="button"
            onClick={() => onTabChange("code")}
            style={{
              padding: "3px 7px",
              borderRadius: 6,
              border: `1px solid ${tokens.blueBorder}`,
              background: tokens.blueBg,
              color: tokens.blue,
              fontSize: 10,
              fontWeight: 700,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            Code
          </button>
          <button
            type="button"
            onClick={() => onTabChange("ai")}
            style={{
              padding: "3px 7px",
              borderRadius: 6,
              border: `1px solid ${tokens.purpleBorder}`,
              background: tokens.purpleBg,
              color: tokens.purple,
              fontSize: 10,
              fontWeight: 700,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            ✨ AI
          </button>
        </div>
      )}

      {/* Bottom Tab Bar */}
      <nav
        style={{
          height: 54,
          background: tokens.surface,
          borderTop: `1px solid ${tokens.border}`,
          padding: "0 8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 5,
          flexShrink: 0,
          zIndex: 50,
          userSelect: "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 4, flex: 1, minWidth: 0 }}>
          {tabs.map((tab) => {
            const active = mobileTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange(tab.key)}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: 9,
                  border: active
                    ? `1px solid ${tokens.blueBorder}`
                    : `1px solid ${tokens.border}`,
                  background: active ? tokens.blueBg : tokens.surfaceMuted,
                  color: active ? tokens.blue : tokens.textMuted,
                  fontSize: 11,
                  fontWeight: active ? 700 : 500,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  minWidth: 0,
                  padding: "0 4px",
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  style={{
                    fontSize: tab.key === "code" ? 10 : 12,
                    fontFamily: tab.key === "code" ? "monospace" : "inherit",
                    fontWeight: 700,
                  }}
                >
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {rightSlot && <div style={{ flexShrink: 0 }}>{rightSlot}</div>}
      </nav>
    </>
  );
};

export default MobileWorkspaceBar;
