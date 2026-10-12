import React, { useRef, useState, useEffect } from "react";
import Editor from "@monaco-editor/react";
import { MonacoBinding } from "y-monaco";
import { useViewport } from "../../hooks/useViewport.js";
import { useWorkspaceTheme } from "../../utils/workspaceTheme.js";

/**
 * Detects Monaco editor language mode from file extension
 */
const getLanguage = (filePath = "") => {
  const ext = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  if (ext === ".js" || ext === ".jsx" || ext === ".mjs" || ext === ".cjs") return "javascript";
  if (ext === ".ts" || ext === ".tsx") return "typescript";
  if (ext === ".py") return "python";
  if (ext === ".json") return "json";
  if (ext === ".html") return "html";
  if (ext === ".css") return "css";
  return "plaintext";
};

const CodeEditor = ({
  file,
  highlightRange = null,
  ydoc = null,
  provider = null,
  currentUser = null,
}) => {
  const [editorInstance, setEditorInstance] = useState(null);
  const { isMobile, isCompact } = useViewport();
  const { tokens } = useWorkspaceTheme();
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const decorationsRef = useRef([]);
  const bindingRef = useRef(null);

  const language = file ? getLanguage(file.path) : "plaintext";
  const initialContent = file?.content !== undefined ? file.content : "// File content not available";

  const applyHighlight = (editor, monaco, range) => {
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model) return;

    if (range && range.startLine && range.endLine) {
      const maxLine = model.getLineCount();
      const safeStart = Math.max(1, Math.min(Number(range.startLine), maxLine));
      const safeEnd = Math.max(safeStart, Math.min(Number(range.endLine), maxLine));
      const maxCol = model.getLineMaxColumn(safeEnd);

      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
        {
          range: new monaco.Range(safeStart, 1, safeEnd, maxCol),
          options: {
            isWholeLine: true,
            className: "monaco-highlight-line",
            linesDecorationsClassName: "monaco-highlight-gutter",
            overviewRuler: {
              color: "#3fb950",
              position: monaco.editor.OverviewRulerLane.Full,
            },
          },
        },
      ]);

      editor.revealLinesInCenter(safeStart, safeEnd);
    } else {
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, []);
    }
  };

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setEditorInstance(editor); // triggers state change so Yjs binding effect runs immediately

    // Apply highlight after a brief tick to ensure model is rendered
    if (highlightRange) {
      setTimeout(() => {
        applyHighlight(editor, monaco, highlightRange);
      }, 80);
    }
  };

  // Bind Monaco model to Yjs Y.Text for real-time collaborative editing
  useEffect(() => {
    if (!editorInstance || !ydoc || !file?.path) return;

    const editor = editorInstance;
    const model = editor.getModel();
    if (!model) return;

    // Clean up previous binding if switching files
    if (bindingRef.current) {
      bindingRef.current.destroy();
      bindingRef.current = null;
    }

    const ytext = ydoc.getText(`file:${file.path}`);

    const setupBinding = () => {
      // If ytext is still empty, seed it with initial file content
      if (ytext.length === 0 && file.content) {
        ydoc.transact(() => {
          if (ytext.length === 0 && file.content) {
            ytext.insert(0, file.content);
          }
        });
      }

      // Set user awareness state for cursor tooltip and color
      if (provider?.awareness && currentUser?.name) {
        provider.awareness.setLocalStateField("user", {
          name: currentUser.name,
          color: currentUser.color || "#38bdf8",
        });
      }

      // Bind Monaco editor to Y.Text
      try {
        bindingRef.current = new MonacoBinding(
          ytext,
          model,
          new Set([editor]),
          provider?.awareness
        );
        console.log(`[CodeEditor] Live Yjs collaborative editing bound for: ${file.path}`);
      } catch (err) {
        console.warn("[CodeEditor] MonacoBinding error:", err);
      }
    };

    // If provider is already synced (or offline), setup binding immediately
    if (!provider || provider.synced) {
      setupBinding();
    } else {
      // If provider is still connecting, wait for sync to avoid overwriting remote edits
      const onSync = (isSynced) => {
        if (isSynced) {
          setupBinding();
        }
      };
      provider.once("sync", onSync);
      return () => {
        provider.off("sync", onSync);
        if (bindingRef.current) {
          bindingRef.current.destroy();
          bindingRef.current = null;
        }
      };
    }

    return () => {
      if (bindingRef.current) {
        bindingRef.current.destroy();
        bindingRef.current = null;
      }
    };
  }, [editorInstance, file?.path, ydoc, provider, currentUser?.name, currentUser?.color]);

  // Re-apply highlight whenever highlightRange or active file changes
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current) return;

    const timer = setTimeout(() => {
      applyHighlight(editorRef.current, monacoRef.current, highlightRange);
    }, 80);

    return () => clearTimeout(timer);
  }, [highlightRange, file]);

  if (!file) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: tokens.editorBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 12,
          color: tokens.textMuted,
        }}
      >
        Select a file or AST node to view source code
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden", background: tokens.editorBg }}>
      <Editor
        height="100%"
        width="100%"
        path={file?.path ? `inmemory://${file.path}` : undefined}
        language={language}
        defaultValue={initialContent}
        theme={tokens.monacoTheme}
        onMount={handleEditorDidMount}
        loading={
          <div
            style={{
              width: "100%",
              height: "100%",
              background: tokens.editorBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              color: tokens.textMuted,
            }}
          >
            Loading Monaco Editor...
          </div>
        }
        options={{
          readOnly: false,
          fontSize: isCompact ? 12 : 13,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          lineNumbers: "on",
          lineNumbersMinChars: isMobile ? 3 : 5,
          glyphMargin: !isMobile,
          folding: !isMobile,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: isMobile ? "on" : "off",
          renderLineHighlight: "all",
          fontFamily: "'Fira Code', 'Cascadia Code', Consolas, 'Courier New', monospace",
        }}
      />
    </div>
  );
};

export default CodeEditor;
