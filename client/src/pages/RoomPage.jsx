import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { ReactFlowProvider } from "reactflow";
import Navbar from "../components/layout/Navbar.jsx";
import WorkspaceShell from "../components/layout/WorkspaceShell.jsx";
import CodeGraph from "../components/graph/CodeGraph.jsx";
import CodeEditor from "../components/editor/CodeEditor.jsx";
import FileTabBar from "../components/editor/FileTabBar.jsx";
import GuestJoinModal from "../components/auth/GuestJoinModal.jsx";
import VoiceDock from "../components/voice/VoiceDock.jsx";
import AnnotationPanel from "../components/annotations/AnnotationPanel.jsx";
import { useAuth } from "../store/authStore.jsx";
import { useEditorSync } from "../hooks/useEditorSync.js";
import { transformGraphData } from "../utils/graphTransform.js";
import { useYjs } from "../collab/useYjs.js";
import { usePresence } from "../collab/usePresence.js";
import { useAnnotations } from "../collab/useAnnotations.js";
import { useVoiceChat } from "../collab/useVoiceChat.js";
import { useWorkspaceTheme } from "../utils/workspaceTheme.js";
import api from "../utils/api.js";

const RoomPageContent = () => {
  const { roomId } = useParams();
  const location = useLocation();
  const { user, accessToken, guestSession, loading: authLoading } = useAuth();
  const { tokens } = useWorkspaceTheme();

  const [roomData, setRoomData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [createdBanner, setCreatedBanner] = useState(() =>
    Boolean(location.state?.justCreated)
  );
  const [bannerCopied, setBannerCopied] = useState(false);

  useEffect(() => {
    if (!createdBanner) return;
    const t = setTimeout(() => setCreatedBanner(false), 6000);
    return () => clearTimeout(t);
  }, [createdBanner]);

  const activeToken = accessToken || guestSession?.guestToken;
  const activeDisplayName =
    roomData?.actor?.displayName ||
    user?.name ||
    guestSession?.displayName ||
    "Collaborator";

  // Yjs CRDT real-time graph state hook
  const { updateNodePosition, subscribeNodesChange, ydoc, provider } = useYjs({
    roomId: roomData ? roomId : null,
    token: activeToken,
    initialNodes: roomData?.session?.nodes || [],
  });

  // Annotations hook (MongoDB persistence + Yjs real-time sync)
  const {
    annotations,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    loading: annotationSubmitting,
  } = useAnnotations({
    roomId: roomData ? roomId : null,
    token: activeToken,
    ydoc,
  });

  const [annotationPanelNode, setAnnotationPanelNode] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const handleGraphUpdate = useCallback((data) => {
    if (!data?.nodes || !data?.edges) return;
    const { nodes: layoutedNodes, edges: transformedEdges } = transformGraphData(
      data.nodes,
      data.edges,
      "TB"
    );
    setRoomData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        session: {
          ...prev.session,
          nodes: layoutedNodes,
          edges: transformedEdges,
          rawNodes: data.nodes,
          rawEdges: data.edges,
          files: data.files || prev.session.files,
        },
      };
    });
  }, []);

  const handleRagUpdate = useCallback((ragData) => {
    console.log("⚡ [CodeMesh] RAG vector store dynamically updated:", ragData);
  }, []);

  const {
    participants,
    remoteSelections,
    broadcastSelection,
    latestRemoteSelection,
    socket,
  } = usePresence({
    roomId: roomData ? roomId : null,
    token: activeToken,
    displayName: activeDisplayName,
    onGraphUpdate: handleGraphUpdate,
    onRagUpdate: handleRagUpdate,
  });

  const voice = useVoiceChat({
    socket,
    roomId: roomData ? roomId : null,
    currentUser: {
      name: activeDisplayName,
      color: roomData?.actor?.color || "#10b981",
    },
  });

  const [remoteNodePositions, setRemoteNodePositions] = useState({});

  useEffect(() => {
    const unsubscribe = subscribeNodesChange((updatedPositions) => {
      setRemoteNodePositions((prev) => ({
        ...prev,
        ...updatedPositions,
      }));
    });
    return unsubscribe;
  }, [subscribeNodesChange]);

  const lastDragTimeRef = useRef(0);

  const handleNodeDrag = useCallback(
    (_, node) => {
      if (node && node.position) {
        const now = Date.now();
        if (now - lastDragTimeRef.current > 40) {
          lastDragTimeRef.current = now;
          updateNodePosition(node.id, node.position.x, node.position.y);
        }
      }
    },
    [updateNodePosition]
  );

  const handleNodeDragStop = useCallback(
    (_, node) => {
      if (node && node.position) {
        lastDragTimeRef.current = Date.now();
        updateNodePosition(node.id, node.position.x, node.position.y);
      }
    },
    [updateNodePosition]
  );

  const isAuthorized = useMemo(() => {
    if (user) return true;
    if (guestSession?.guestToken && guestSession?.roomId === roomId) return true;
    return false;
  }, [user, guestSession, roomId]);

  const fetchRoom = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/api/rooms/${roomId}`);
      const { room, session, actor } = response.data;

      const { nodes: layoutedNodes, edges: transformedEdges } = transformGraphData(
        session.nodes || [],
        session.edges || [],
        "TB"
      );

      setRoomData({
        room,
        session: {
          ...session,
          nodes: layoutedNodes,
          edges: transformedEdges,
          rawNodes: session.nodes,
          rawEdges: session.edges,
        },
        actor,
      });
      setShowJoinModal(false);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        setShowJoinModal(true);
      } else {
        setError(
          err.response?.data?.error ||
            err.message ||
            "Room not found or has expired."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthorized) {
      fetchRoom();
    } else {
      setLoading(false);
      setShowJoinModal(true);
    }
  }, [authLoading, isAuthorized, fetchRoom]);

  const {
    files,
    activeFile,
    highlightRange,
    focusNode,
    switchFile,
  } = useEditorSync(roomData?.session?.files || []);

  const metrics = useMemo(() => {
    if (!roomData?.session?.nodes) {
      return { totalFunctions: 0, totalClasses: 0, totalFiles: 0 };
    }
    return {
      totalFunctions: roomData.session.nodes.filter((n) => n.type === "function").length,
      totalClasses: roomData.session.nodes.filter((n) => n.type === "class").length,
      totalFiles: roomData.session.nodes.filter((n) => n.type === "file").length,
    };
  }, [roomData?.session?.nodes]);

  const handleNodeSelect = (node) => {
    setSelectedNode(node || null);
    if (node) focusNode(node);
  };

  const handleOpenAnnotations = useCallback(
    (nodeId) => {
      if (!roomData?.session?.nodes) return;
      const target =
        roomData.session.nodes.find((n) => n.id === nodeId) ||
        roomData.session.rawNodes?.find((n) => n.id === nodeId) ||
        { id: nodeId, data: { label: nodeId } };
      setAnnotationPanelNode(target);
    },
    [roomData?.session?.nodes, roomData?.session?.rawNodes]
  );

  useEffect(() => {
    if (!latestRemoteSelection?.selectedNodeId || !roomData?.session?.nodes) return;
    const targetNode =
      roomData.session.nodes.find((n) => n.id === latestRemoteSelection.selectedNodeId) ||
      roomData.session.rawNodes?.find((n) => n.id === latestRemoteSelection.selectedNodeId);

    if (targetNode) {
      setSelectedNode(targetNode);
      focusNode(targetNode);
    }
  }, [latestRemoteSelection, roomData?.session?.nodes, roomData?.session?.rawNodes, focusNode]);

  const handleSyncGraph = useCallback(async () => {
    if (!activeFile || !roomData || isSyncing) return;
    const sessionId =
      roomData.room?.sessionId ||
      roomData.session?.sessionId ||
      roomData.session?._id;
    if (!sessionId) return;

    setIsSyncing(true);
    try {
      const ytext = ydoc?.getText(`file:${activeFile.path}`);
      const content =
        ytext && ytext.length > 0 ? ytext.toString() : activeFile.content;

      const res = await api.post("/api/parse/sync-file", {
        sessionId,
        roomId,
        filePath: activeFile.path,
        content,
      });

      if (res.data?.nodes && res.data?.edges) {
        handleGraphUpdate(res.data);
      }
    } catch (err) {
      console.error("Failed to sync graph:", err);
    } finally {
      setIsSyncing(false);
    }
  }, [activeFile, roomData, isSyncing, ydoc, roomId, handleGraphUpdate]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSyncGraph();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSyncGraph]);

  // Error state
  if (error) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: tokens.bg,
          color: tokens.text,
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
          padding: 24,
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: tokens.dangerBg,
            border: `1px solid ${tokens.dangerBorder}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 20,
            color: tokens.danger,
          }}
        >
          <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 8px 0" }}>
          Room Not Found or Expired
        </h1>
        <p style={{ fontSize: 14, color: tokens.textMuted, maxWidth: 440, margin: "0 0 24px 0" }}>
          This collaboration room either does not exist or has expired after its 7-day retention period.
        </p>
        <Link
          to="/"
          style={{
            padding: "10px 18px",
            borderRadius: 9,
            background: tokens.surface,
            border: `1px solid ${tokens.border}`,
            color: tokens.blue,
            fontSize: 13,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Return to CodeMesh Home
        </Link>
      </div>
    );
  }

  // Loading state
  if ((loading || authLoading) && !roomData) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: tokens.bg,
          color: tokens.textMuted,
          gap: 16,
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: "50%",
            border: `3px solid ${tokens.blueBorder}`,
            borderTopColor: tokens.blue,
            animation: "spin 0.8s linear infinite",
          }}
        />
        <p style={{ fontSize: 13 }}>Loading collaboration room...</p>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const isGuestMode = !user || Boolean(guestSession);
  const activeActorName = roomData?.actor?.displayName || user?.name || guestSession?.displayName || "Guest";

  const navbar = (
    <Navbar
      roomId={roomId}
      actorName={activeActorName}
      isGuest={isGuestMode}
      participants={participants}
    />
  );

  if (!roomData) {
    return (
      <div
        style={{
          height: "100dvh",
          width: "100%",
          background: tokens.bg,
          color: tokens.text,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {showJoinModal && <GuestJoinModal roomId={roomId} onJoined={() => fetchRoom()} />}
        {navbar}
      </div>
    );
  }

  return (
    <WorkspaceShell
      navbar={navbar}
      files={files}
      activeFilePath={activeFile?.path || ""}
      onSelectFile={switchFile}
      selectedNode={selectedNode}
      metrics={metrics}
      aiProps={{
        sessionId: roomData.room?.sessionId || roomData.session?.sessionId || roomData.session?._id,
        ydoc,
        currentUser: {
          name: activeDisplayName,
          color: roomData.actor?.color || "#58a6ff",
        },
        isRoomView: true,
      }}
      overlays={
        <>
          {createdBanner && (
            <div
              style={{
                position: "fixed",
                top: 60,
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 75,
                maxWidth: "calc(100vw - 24px)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 14px",
                borderRadius: 12,
                background: tokens.surfaceElevated,
                border: `1px solid ${tokens.accentBorder}`,
                boxShadow: tokens.shadowLg,
                fontSize: 12,
                color: tokens.text,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: tokens.accent,
                  flexShrink: 0,
                }}
              />
              <span style={{ fontWeight: 600 }}>
                Room live &amp; invite link copied!
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  setBannerCopied(true);
                  setTimeout(() => setBannerCopied(false), 1800);
                }}
                style={{
                  padding: "3px 8px",
                  borderRadius: 6,
                  border: `1px solid ${tokens.blueBorder}`,
                  background: tokens.blueBg,
                  color: tokens.blue,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {bannerCopied ? "Copied!" : "Copy Link"}
              </button>
              <button
                type="button"
                onClick={() => setCreatedBanner(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: tokens.textMuted,
                  cursor: "pointer",
                  padding: 2,
                }}
              >
                ✕
              </button>
            </div>
          )}

          <VoiceDock
            {...voice}
            currentUser={{
              name: activeDisplayName,
              color: roomData?.actor?.color || "#10b981",
            }}
          />
        </>
      }
      graphContent={
        <>
          <CodeGraph
            rawNodes={roomData.session.rawNodes || roomData.session.nodes || []}
            rawEdges={roomData.session.rawEdges || roomData.session.edges || []}
            onNodeSelect={handleNodeSelect}
            onNodeDrag={handleNodeDrag}
            onNodeDragStop={handleNodeDragStop}
            remoteSelections={remoteSelections}
            broadcastSelection={broadcastSelection}
            remoteNodePositions={remoteNodePositions}
            annotations={annotations}
            onOpenAnnotations={handleOpenAnnotations}
          />
          {annotationPanelNode && (
            <AnnotationPanel
              node={annotationPanelNode}
              annotations={annotations[annotationPanelNode.id] || []}
              onAddAnnotation={(text) =>
                addAnnotation(
                  annotationPanelNode.id,
                  annotationPanelNode.data?.label || annotationPanelNode.id,
                  text
                )
              }
              onUpdateAnnotation={(annotationId, text) =>
                updateAnnotation(annotationPanelNode.id, annotationId, text)
              }
              onDeleteAnnotation={(annotationId) =>
                deleteAnnotation(annotationPanelNode.id, annotationId)
              }
              onClose={() => setAnnotationPanelNode(null)}
              currentActorName={activeDisplayName}
              currentActorId={user?._id || guestSession?.displayName || ""}
              isRoomOwner={Boolean(
                roomData?.room?.owner &&
                  user?._id &&
                  String(roomData.room.owner) === String(user._id)
              )}
              loading={annotationSubmitting}
            />
          )}
        </>
      }
      renderEditorPane={({ showFilesSidebar, toggleFilesSidebar }) => (
        <>
          <FileTabBar
            files={files}
            activeFilePath={activeFile?.path || ""}
            onSwitchFile={switchFile}
            onSyncGraph={handleSyncGraph}
            isSyncing={isSyncing}
            showFilesSidebar={showFilesSidebar}
            onToggleFilesSidebar={toggleFilesSidebar}
          />
          <div style={{ flex: 1, width: "100%", height: "100%", position: "relative", overflow: "hidden" }}>
            <CodeEditor
              file={activeFile}
              highlightRange={highlightRange}
              ydoc={ydoc}
              provider={provider}
              currentUser={{
                name: activeDisplayName,
                color: roomData?.actor?.color || "#58a6ff",
              }}
            />
          </div>
        </>
      )}
      centerFooterSlot={
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "monospace", fontSize: 11 }}>
          <span style={{ color: tokens.textFaint }}>Room:</span>
          <span style={{ color: tokens.blue, fontWeight: 600 }}>{roomId}</span>
          <span style={{ color: tokens.textFaint }}>•</span>
          <span style={{ color: tokens.textSecondary }}>
            Viewing as:{" "}
            <strong style={{ color: isGuestMode ? tokens.amber : tokens.accentText }}>
              {activeActorName}
            </strong>
            {isGuestMode && " (Guest)"}
          </span>
        </div>
      }
    />
  );
};

export const RoomPage = () => {
  return (
    <ReactFlowProvider>
      <RoomPageContent />
    </ReactFlowProvider>
  );
};

export default RoomPage;
