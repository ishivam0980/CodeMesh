import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";

/**
 * Hook to manage Socket.io live presence, participant badges, and cursor selection sync
 * @param {{ roomId: string, token: string, displayName: string }} params
 */
export const usePresence = ({ roomId, token, displayName, onGraphUpdate, onRagUpdate }) => {
  const [participants, setParticipants] = useState([]);
  const [remoteSelections, setRemoteSelections] = useState({});
  const [latestRemoteSelection, setLatestRemoteSelection] = useState(null);
  const [socketInstance, setSocketInstance] = useState(null);
  const socketRef = useRef(null);

  // Keep latest callbacks in refs to avoid re-triggering socket connection
  const onGraphUpdateRef = useRef(onGraphUpdate);
  useEffect(() => {
    onGraphUpdateRef.current = onGraphUpdate;
  }, [onGraphUpdate]);

  const onRagUpdateRef = useRef(onRagUpdate);
  useEffect(() => {
    onRagUpdateRef.current = onRagUpdate;
  }, [onRagUpdate]);

  useEffect(() => {
    if (!roomId || !token) return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

    const socket = io(socketUrl, {
      auth: { token },
      transports: ["websocket", "polling"],
      withCredentials: true,
    });
    socketRef.current = socket;
    setSocketInstance(socket);

    socket.on("connect", () => {
      socket.emit("join-room", { roomId, displayName });
    });

    socket.on("room-participants", (allParticipants) => {
      setParticipants(allParticipants);
    });

    socket.on("user-joined", (participant) => {
      setParticipants((prev) => {
        const filtered = prev.filter((p) => p.socketId !== participant.socketId);
        return [...filtered, participant];
      });
    });

    socket.on("user-left", ({ socketId }) => {
      setParticipants((prev) => prev.filter((p) => p.socketId !== socketId));
      setRemoteSelections((prev) => {
        const next = { ...prev };
        delete next[socketId];
        return next;
      });
    });

    socket.on("cursor-update", ({ userId, socketId, selectedNodeId, displayName, color }) => {
      const key = userId || socketId;
      const now = Date.now();
      setRemoteSelections((prev) => {
        const next = { ...prev };
        if (!selectedNodeId) {
          delete next[key];
        } else {
          next[key] = { selectedNodeId, displayName, color, updatedAt: now };
        }
        return next;
      });

      if (selectedNodeId) {
        setLatestRemoteSelection({
          userId: key,
          selectedNodeId,
          displayName,
          color,
          timestamp: now,
        });
      }
    });

    socket.on("graph-updated", (graphData) => {
      if (onGraphUpdateRef.current) {
        onGraphUpdateRef.current(graphData);
      }
    });

    socket.on("rag-updated", (ragData) => {
      if (onRagUpdateRef.current) {
        onRagUpdateRef.current(ragData);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketInstance(null);
    };
  }, [roomId, token, displayName]);

  /**
   * Broadcasts the currently focused/selected node ID to other peers
   */
  const broadcastSelection = useCallback(
    (nodeId) => {
      if (!socketRef.current || !roomId) return;
      socketRef.current.emit("cursor-update", {
        roomId,
        selectedNodeId: nodeId || null,
      });
    },
    [roomId]
  );

  return {
    participants,
    remoteSelections,
    broadcastSelection,
    latestRemoteSelection,
    socket: socketInstance || socketRef.current,
  };
};

export default usePresence;
