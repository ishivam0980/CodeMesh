import React, { useState } from "react";
import ExplainTab from "./ExplainTab.jsx";
import GroupAskTab from "./GroupAskTab.jsx";
import MyAskTab from "./MyAskTab.jsx";
import { useAI } from "../../hooks/useAI.js";
import { useGroupChat } from "../../collab/useGroupChat.js";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

export const AIPanel = ({
  selectedNode,
  sessionId,
  ydoc,
  currentUser = {},
  isRoomView = true,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState("explain"); // 'explain' | 'group' | 'my'
  const { tokens } = useWorkspaceTheme();

  // Hook for Explain & Private Q&A
  const { explanation, explainLoading, explainError, explainNode, askQuestion } =
    useAI({
      sessionId,
      selectedNode,
    });

  // Hook for Group Q&A (synchronized via Yjs)
  const { messages: groupMessages, isAIBusy, sendGroupMessage } = useGroupChat({
    ydoc: isRoomView ? ydoc : null,
    sessionId,
    currentUser,
  });

  const tabBtnStyle = (tabKey) => {
    const isActive = activeTab === tabKey;
    return {
      padding: "5px 11px",
      borderRadius: 7,
      fontSize: 11,
      fontWeight: isActive ? 700 : 500,
      cursor: "pointer",
      border: isActive ? `1px solid ${tokens.blueBorder}` : "1px solid transparent",
      background: isActive ? tokens.blueBg : "transparent",
      color: isActive ? tokens.blue : tokens.textMuted,
      display: "flex",
      alignItems: "center",
      gap: 5,
    };
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: tokens.surface,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* ─── Top Tab Bar ─── */}
      <div
        style={{
          height: 38,
          padding: "0 10px",
          background: tokens.surfaceMuted,
          borderBottom: `1px solid ${tokens.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {/* Explain Tab */}
          <button
            type="button"
            onClick={() => setActiveTab("explain")}
            style={tabBtnStyle("explain")}
          >
            <span>✨</span>
            <span>Explain</span>
          </button>

          {/* Group Ask Tab (Only in room view) */}
          {isRoomView && (
            <button
              type="button"
              onClick={() => setActiveTab("group")}
              style={tabBtnStyle("group")}
            >
              <span>💬</span>
              <span>Group Ask</span>
            </button>
          )}

          {/* My Chat Tab */}
          <button
            type="button"
            onClick={() => setActiveTab("my")}
            style={tabBtnStyle("my")}
          >
            <span>🔒</span>
            <span>My Chat</span>
          </button>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              color: "#94a3b8",
              cursor: "pointer",
              padding: 4,
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
            }}
            title="Close AI panel"
          >
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* ─── Tab Content (Kept mounted to preserve state & scroll) ─── */}
      <div
        style={{
          flex: 1,
          display: activeTab === "explain" ? "flex" : "none",
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <ExplainTab
          selectedNode={selectedNode}
          explanation={explanation}
          loading={explainLoading}
          error={explainError}
          onRefresh={() => explainNode(sessionId, selectedNode)}
        />
      </div>

      {isRoomView && (
        <div
          style={{
            flex: 1,
            display: activeTab === "group" ? "flex" : "none",
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          <GroupAskTab
            messages={groupMessages}
            onSendMessage={(q) => sendGroupMessage(q, sessionId)}
            isAIBusy={isAIBusy}
            currentUser={currentUser}
          />
        </div>
      )}

      <div
        style={{
          flex: 1,
          display: activeTab === "my" ? "flex" : "none",
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <MyAskTab sessionId={sessionId} onAskQuestion={askQuestion} />
      </div>
    </div>
  );
};

export default AIPanel;
