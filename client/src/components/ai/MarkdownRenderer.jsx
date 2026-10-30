import React from "react";
import ReactMarkdown from "react-markdown";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

/**
 * Shared markdown renderer with inline vs block code detection and Light/Dark workspace theme support.
 */
const MarkdownRenderer = ({ content, fontSize = 13 }) => {
  const { tokens } = useWorkspaceTheme();
  if (!content) return null;

  return (
    <div
      style={{
        fontSize,
        lineHeight: 1.7,
        color: tokens.textSecondary,
        wordBreak: "break-word",
      }}
    >
      <ReactMarkdown
        components={{
          h1: ({ children }) => (
            <div style={{ fontSize: fontSize + 2, fontWeight: 700, color: tokens.text, margin: "14px 0 8px 0" }}>
              {children}
            </div>
          ),
          h2: ({ children }) => (
            <div style={{ fontSize: fontSize + 1, fontWeight: 700, color: tokens.text, margin: "12px 0 6px 0" }}>
              {children}
            </div>
          ),
          h3: ({ children }) => (
            <div style={{ fontSize, fontWeight: 600, color: tokens.text, margin: "10px 0 4px 0" }}>
              {children}
            </div>
          ),
          p: ({ children }) => (
            <p style={{ margin: "0 0 11px 0", lineHeight: 1.7 }}>{children}</p>
          ),
          ul: ({ children }) => (
            <ul style={{ paddingLeft: 20, margin: "4px 0 11px 0" }}>{children}</ul>
          ),
          ol: ({ children }) => (
            <ol style={{ paddingLeft: 20, margin: "4px 0 11px 0" }}>{children}</ol>
          ),
          li: ({ children }) => (
            <li style={{ margin: "2px 0", lineHeight: 1.6 }}>{children}</li>
          ),
          strong: ({ children }) => (
            <strong style={{ color: tokens.text, fontWeight: 700 }}>{children}</strong>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: tokens.blue, textDecoration: "none" }}
            >
              {children}
            </a>
          ),
          pre: ({ children, ...props }) => (
            <pre
              style={{
                background: tokens.bgSubtle,
                border: `1px solid ${tokens.border}`,
                borderRadius: 8,
                padding: "10px 12px",
                overflowX: "auto",
                fontSize: fontSize - 1,
                fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
                margin: "8px 0 12px 0",
                lineHeight: 1.5,
                color: tokens.text,
              }}
              {...props}
            >
              {children}
            </pre>
          ),
          code: ({ children, className, node, ...props }) => {
            const hasNewline = typeof children === "string" && children.includes("\n");
            const isBlock = (className && className.startsWith("language-")) || hasNewline;

            if (isBlock) {
              return <code {...props}>{children}</code>;
            }

            return (
              <code
                style={{
                  background: tokens.bgSubtle,
                  color: tokens.blue,
                  padding: "1.5px 5px",
                  borderRadius: 4,
                  fontSize: fontSize - 1,
                  fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
                  fontWeight: 600,
                  display: "inline",
                  border: `1px solid ${tokens.border}`,
                }}
                {...props}
              >
                {children}
              </code>
            );
          },
          blockquote: ({ children }) => (
            <blockquote
              style={{
                borderLeft: `3px solid ${tokens.blue}`,
                paddingLeft: 12,
                margin: "8px 0",
                color: tokens.textMuted,
                fontStyle: "italic",
              }}
            >
              {children}
            </blockquote>
          ),
          hr: () => (
            <hr
              style={{
                border: "none",
                borderTop: `1px solid ${tokens.border}`,
                margin: "12px 0",
              }}
            />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;
