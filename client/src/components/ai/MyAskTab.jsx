import React, { useState, useRef, useEffect } from "react";
import MarkdownRenderer from "./MarkdownRenderer.jsx";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

export const MyAskTab = ({ sessionId, onAskQuestion }) => {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const { tokens } = useWorkspaceTheme();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim() || loading || !sessionId) return;

    const q = question.trim();
    setQuestion("");

    const msgId = `priv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setMessages((prev) => [
      ...prev,
      { id: msgId, question: q, answer: null, status: "pending", timestamp: Date.now() },
    ]);
    setLoading(true);

    try {
      const answer = await onAskQuestion(sessionId, q);
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, answer, status: "done" } : m))
      );
    } catch (err) {
      const errorMsg =
        err.response?.data?.answer ||
        err.response?.data?.error ||
        err.message ||
        "Failed to get response. Please try again.";

      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, answer: errorMsg, status: "error" } : m))
      );
    } finally {
      setLoading(false);
    }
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
                background: tokens.purpleBg,
                border: `1px solid ${tokens.purpleBorder}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: tokens.purple,
                marginBottom: 12,
              }}
            >
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: tokens.text, marginBottom: 4 }}>
              Private Code Assistant
            </div>
            <div style={{ fontSize: 12, maxWidth: 225, lineHeight: 1.55 }}>
              Ask anything grounded in the codebase. Only you see this conversation.
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div
                style={{
                  alignSelf: "flex-end",
                  maxWidth: "90%",
                  background: tokens.purpleBg,
                  border: `1px solid ${tokens.purpleBorder}`,
                  borderRadius: "12px 12px 2px 12px",
                  padding: "8px 12px",
                }}
              >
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
                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 700, color: tokens.purple, marginBottom: 6 }}>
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
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: "10px 12px",
          background: tokens.surfaceMuted,
          borderTop: `1px solid ${tokens.border}`,
          flexShrink: 0,
        }}
      >
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
            placeholder={loading ? "AI is thinking..." : "Ask a private question about this codebase..."}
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
            }}
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            style={{
              padding: "8px 12px",
              borderRadius: 9,
              background: loading || !question.trim() ? tokens.bgSubtle : tokens.purple,
              color: loading || !question.trim() ? tokens.textFaint : "#ffffff",
              border: `1px solid ${loading || !question.trim() ? tokens.border : tokens.purple}`,
              cursor: loading || !question.trim() ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: 40,
            }}
            title="Send private question"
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

export default MyAskTab;
