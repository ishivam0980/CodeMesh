import React, { useState, useRef, useEffect } from "react";
import MarkdownRenderer from "./MarkdownRenderer.jsx";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

export const GroupAskTab = ({
  messages = [],
  onSendMessage,
  isAIBusy = false,
}) => {
  const [question, setQuestion] = useState("");
  const messagesEndRef = useRef(null);
  const { tokens } = useWorkspaceTheme();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question.trim() || isAIBusy) return;
    onSendMessage(question.trim());
    setQuestion("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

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
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "14px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {messages.length === 0 ? (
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
                marginBottom: 12,
              }}
            >
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: tokens.text, marginBottom: 4 }}>
              Group Codebase Q&amp;A
            </div>
            <div style={{ fontSize: 12, maxWidth: 225, lineHeight: 1.55 }}>
              Ask anything about this codebase. Everyone in the room sees answers in real time.
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const authorColor = msg.authorColor || tokens.blue;
            return (
              <div key={msg.id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div
                  style={{
                    alignSelf: "flex-end",
                    maxWidth: "90%",
                    background: tokens.blueBg,
                    border: `1px solid ${tokens.blueBorder}`,
                    borderRadius: "12px 12px 2px 12px",
                    padding: "8px 12px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700, marginBottom: 3, color: authorColor }}>
                    <span>{msg.authorName || "Collaborator"}</span>
                    <span style={{ color: tokens.textMuted, fontWeight: 400 }}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: tokens.text, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                    {msg.question}
                  </div>
                </div>

                <div
                  style={{
                    alignSelf: "flex-start",
                    maxWidth: "96%",
                    background: tokens.surfaceMuted,
                    border: `1px solid ${tokens.border}`,
                    borderRadius: "12px 12px 12px 2px",
                    padding: "10px 14px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 700, color: tokens.blue, marginBottom: 6 }}>
                    <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <span>CodeMesh AI</span>
                  </div>

                  {msg.status === "pending" ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 0", color: tokens.textMuted, fontSize: 11 }}>
                      <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" />
                        <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" />
                      </svg>
                      <span>Thinking...</span>
                    </div>
                  ) : msg.status === "error" ? (
                    <div style={{ fontSize: 12, color: tokens.danger }}>
                      {msg.answer || "Failed to generate answer. Please try again."}
                    </div>
                  ) : (
                    <MarkdownRenderer content={msg.answer || ""} fontSize={12.5} />
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: "10px 12px",
          background: tokens.surfaceMuted,
          borderTop: `1px solid ${tokens.border}`,
          display: "flex",
          flexDirection: "column",
          gap: 6,
          flexShrink: 0,
        }}
      >
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isAIBusy}
            placeholder={isAIBusy ? "AI is responding..." : "Ask a question to the room..."}
            rows={2}
            style={{
              flex: 1,
              background: tokens.surface,
              border: `1px solid ${tokens.border}`,
              borderRadius: 9,
              padding: "8px 10px",
              color: tokens.text,
              fontSize: 13,
              fontFamily: "inherit",
              resize: "none",
              outline: "none",
              boxSizing: "border-box",
              opacity: isAIBusy ? 0.6 : 1,
            }}
          />
          <button
            type="submit"
            disabled={isAIBusy || !question.trim()}
            style={{
              padding: "8px 12px",
              borderRadius: 9,
              background: isAIBusy || !question.trim() ? tokens.bgSubtle : tokens.blue,
              color: isAIBusy || !question.trim() ? tokens.textFaint : "#ffffff",
              border: `1px solid ${isAIBusy || !question.trim() ? tokens.border : tokens.blue}`,
              cursor: isAIBusy || !question.trim() ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: 40,
            }}
            title="Send to group"
          >
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default GroupAskTab;
