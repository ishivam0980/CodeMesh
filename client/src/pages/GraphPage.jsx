import React, { useState, useEffect, useMemo } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { ReactFlowProvider } from "reactflow";
import Navbar from "../components/layout/Navbar.jsx";
import WorkspaceShell from "../components/layout/WorkspaceShell.jsx";
import CodeGraph from "../components/graph/CodeGraph.jsx";
import CodeEditor from "../components/editor/CodeEditor.jsx";
import FileTabBar from "../components/editor/FileTabBar.jsx";
import ShareRoomButton from "../components/room/ShareRoomButton.jsx";
import { useEditorSync } from "../hooks/useEditorSync.js";
import { useWorkspaceTheme } from "../utils/workspaceTheme.js";

const GraphPageContent = () => {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { tokens } = useWorkspaceTheme();

  const [selectedNode, setSelectedNode] = useState(null);

  const [sessionData, setSessionData] = useState(() => {
    if (location.state?.nodes && location.state?.edges) {
      return location.state;
    }
    if (sessionId) {
      try {
        const cached = sessionStorage.getItem(`codemesh:${sessionId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.nodes && parsed?.edges) {
            return parsed;
          }
        }
      } catch (err) {
        console.error("Error reading from sessionStorage:", err);
      }
    }
    return null;
  });

  const {
    files,
    activeFile,
    highlightRange,
    focusNode,
    switchFile,
  } = useEditorSync(sessionData?.files || []);

  useEffect(() => {
    if (!sessionData) {
      if (sessionId) {
        try {
          const cached = sessionStorage.getItem(`codemesh:${sessionId}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed?.nodes && parsed?.edges) {
              setSessionData(parsed);
              return;
            }
          }
        } catch (err) {
          console.error("Error reading from sessionStorage:", err);
        }
      }
      navigate("/", { replace: true });
    }
  }, [sessionData, sessionId, navigate]);

  const metrics = useMemo(() => {
    if (!sessionData?.nodes) {
      return { totalFunctions: 0, totalClasses: 0, totalFiles: 0 };
    }
    return {
      totalFunctions: sessionData.nodes.filter((n) => n.type === "function").length,
      totalClasses: sessionData.nodes.filter((n) => n.type === "class").length,
      totalFiles: sessionData.nodes.filter((n) => n.type === "file").length,
    };
  }, [sessionData?.nodes]);

  const handleNodeSelect = (node) => {
    setSelectedNode(node || null);
    if (node) focusNode(node);
  };

  if (!sessionData) {
    return null;
  }

  return (
    <WorkspaceShell
      navbar={<Navbar sessionId={sessionId} />}
      files={files}
      activeFilePath={activeFile?.path || ""}
      onSelectFile={switchFile}
      selectedNode={selectedNode}
      metrics={metrics}
      aiProps={{ sessionId, isRoomView: false }}
      graphContent={
        <CodeGraph
          rawNodes={sessionData.rawNodes || sessionData.nodes || []}
          rawEdges={sessionData.rawEdges || sessionData.edges || []}
          onNodeSelect={handleNodeSelect}
        />
      }
      renderEditorPane={({ showFilesSidebar, toggleFilesSidebar }) => (
        <>
          <FileTabBar
            files={files}
            activeFilePath={activeFile?.path || ""}
            onSwitchFile={switchFile}
            showFilesSidebar={showFilesSidebar}
            onToggleFilesSidebar={toggleFilesSidebar}
          />
          <div style={{ flex: 1, width: "100%", height: "100%", position: "relative", overflow: "hidden" }}>
            <CodeEditor file={activeFile} highlightRange={highlightRange} />
          </div>
        </>
      )}
      centerFooterSlot={
        activeFile && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "monospace", fontSize: 11 }}>
            <span style={{ color: tokens.textFaint }}>Active:</span>
            <span style={{ color: tokens.textSecondary }}>{activeFile.path}</span>
            {highlightRange && (
              <span
                style={{
                  background: tokens.accentBg,
                  color: tokens.accentText,
                  border: `1px solid ${tokens.accentBorder}`,
                  padding: "1px 6px",
                  borderRadius: 4,
                  fontSize: 10,
                }}
              >
                Lines L{highlightRange.startLine}-L{highlightRange.endLine}
              </span>
            )}
          </div>
        )
      }
      rightFooterSlot={<ShareRoomButton sessionId={sessionId} openUpward={true} />}
      mobileRightSlot={<ShareRoomButton sessionId={sessionId} openUpward={true} compactLabel={true} />}
    />
  );
};

const GraphPage = () => {
  return (
    <ReactFlowProvider>
      <GraphPageContent />
    </ReactFlowProvider>
  );
};

export default GraphPage;
