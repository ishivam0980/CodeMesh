import { useState, useEffect, useCallback } from "react";

/**
 * Normalizes file path to forward slashes without leading/trailing slashes
 */
const normalize = (p = "") => {
  return String(p).replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
};

/**
 * Custom hook to manage Monaco active file and line range highlighting in sync with the AST graph
 * @param {Array<{ path: string, content: string }>} initialFiles
 */
export const useEditorSync = (initialFiles = []) => {
  const [files, setFiles] = useState(initialFiles);
  const [activeFile, setActiveFile] = useState(() => (initialFiles.length > 0 ? initialFiles[0] : null));
  const [highlightRange, setHighlightRange] = useState(null);

  // Keep files state updated when initialFiles change (e.g. fresh session load)
  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      setFiles(initialFiles);
      setActiveFile((current) => {
        if (!current) return initialFiles[0];
        const match = initialFiles.find((f) => normalize(f.path) === normalize(current.path));
        return match || initialFiles[0];
      });
    }
  }, [initialFiles]);

  /**
   * Focuses a graph node in the editor:
   * - Switches to the node's file
   * - Sets highlight range to node's lineStart and lineEnd (if non-file node)
   */
  const focusNode = useCallback(
    (node) => {
      if (!node) return;

      const targetPath = normalize(node.data?.filePath || node.filePath || "");

      // Find corresponding file in our session files list
      const matchedFile = files.find((f) => {
        const filePath = normalize(f.path);
        if (filePath === targetPath) return true;
        if (filePath.endsWith(targetPath) || targetPath.endsWith(filePath)) return true;
        // Fallback: match by basename (e.g. calc.js)
        const fileBase = filePath.split("/").pop();
        const targetBase = targetPath.split("/").pop();
        return fileBase && targetBase && fileBase === targetBase;
      });

      if (matchedFile) {
        setActiveFile(matchedFile);
      }

      // File nodes do not highlight lines, only function and class nodes do
      const nodeType = node.data?.type || node.type;
      const lineStart = node.data?.lineStart ?? node.lineStart;
      const lineEnd = node.data?.lineEnd ?? node.lineEnd;

      if (
        nodeType !== "file" &&
        lineStart !== undefined &&
        lineEnd !== undefined &&
        lineStart !== null &&
        lineEnd !== null
      ) {
        setHighlightRange({
          startLine: Number(lineStart),
          endLine: Number(lineEnd),
        });
      } else {
        setHighlightRange(null);
      }
    },
    [files]
  );

  /**
   * Manually switches active file (e.g. from FileTabBar) and clears active line highlighting
   */
  const switchFile = useCallback(
    (filePath) => {
      const targetPath = normalize(filePath);
      const matchedFile = files.find((f) => {
        const currentPath = normalize(f.path);
        return currentPath === targetPath || currentPath.endsWith(targetPath);
      });

      if (matchedFile) {
        setActiveFile(matchedFile);
        setHighlightRange(null);
      }
    },
    [files]
  );

  return {
    files,
    activeFile,
    highlightRange,
    focusNode,
    switchFile,
  };
};

export default useEditorSync;
