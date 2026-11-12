import { useEffect, useRef, useState, useCallback } from "react";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";

/**
 * Hook to manage Yjs CRDT shared document and WebSocket provider for a room
 * @param {{ roomId: string, token: string, initialNodes: Array }} params
 */
export const useYjs = ({ roomId, token, initialNodes = [] }) => {
  const [synced, setSynced] = useState(false);
  const [provider, setProvider] = useState(null);
  const docRef = useRef(null);
  const providerRef = useRef(null);
  const nodesMapRef = useRef(null);
  const annotationsMapRef = useRef(null);

  // Keep latest initialNodes in ref so handleSync has them without re-subscribing
  const initialNodesRef = useRef(initialNodes);
  useEffect(() => {
    initialNodesRef.current = initialNodes;
  }, [initialNodes]);

  // Position change listeners registered by consumer
  const listenersRef = useRef(new Set());

  useEffect(() => {
    if (!roomId || !token) return;

    // 1. Create a single Y.Doc instance for this room
    const ydoc = new Y.Doc();
    docRef.current = ydoc;

    // 2. Resolve WebSocket host URL
    const envUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
    const wsUrl = envUrl.replace(/^http/, "ws");

    // 3. Connect via WebsocketProvider: path /yjs/:roomId?token=...
    const provider = new WebsocketProvider(
      `${wsUrl}/yjs`,
      roomId,
      ydoc,
      {
        params: { token },
        connect: true,
      }
    );
    providerRef.current = provider;
    setProvider(provider);

    // 4. Access shared nodes map: nodeId -> { x, y }
    const nodesMap = ydoc.getMap("nodesMap");
    nodesMapRef.current = nodesMap;

    // Shared annotations map: nodeId -> [annotation, ...]
    const annotationsMap = ydoc.getMap("annotations");
    annotationsMapRef.current = annotationsMap;

    const handleSync = (isSynced) => {
      setSynced(isSynced);

      if (isSynced) {
        if (nodesMap.size === 0 && initialNodesRef.current?.length > 0) {
          // First user to open room: populate initial positions in doc
          ydoc.transact(() => {
            initialNodesRef.current.forEach((node) => {
              if (node.id && node.position) {
                nodesMap.set(node.id, { x: node.position.x, y: node.position.y });
              }
            });
          });
        } else if (nodesMap.size > 0) {
          // Room already has saved node positions: notify local listeners immediately
          const existingPositions = {};
          nodesMap.forEach((pos, nodeId) => {
            if (pos) {
              existingPositions[nodeId] = pos;
            }
          });
          listenersRef.current.forEach((cb) => cb(existingPositions));
        }
      }
    };

    provider.on("sync", handleSync);

    // 5. Observe map changes and notify listeners
    const handleMapChange = (event) => {
      // Ignore local transactions initiated by our own drag to prevent feedback jitter
      if (event.transaction.local) return;

      const updatedPositions = {};
      event.keysChanged.forEach((nodeId) => {
        const pos = nodesMap.get(nodeId);
        if (pos) {
          updatedPositions[nodeId] = pos;
        }
      });

      if (Object.keys(updatedPositions).length > 0) {
        listenersRef.current.forEach((cb) => cb(updatedPositions));
      }
    };

    nodesMap.observe(handleMapChange);

    return () => {
      nodesMap.unobserve(handleMapChange);
      provider.off("sync", handleSync);
      provider.destroy();
      ydoc.destroy();
      docRef.current = null;
      setProvider(null);
      providerRef.current = null;
      nodesMapRef.current = null;
      annotationsMapRef.current = null;
    };
  }, [roomId, token]);

  /**
   * Updates position of a node in the shared Yjs Map
   */
  const updateNodePosition = useCallback((nodeId, x, y) => {
    if (!nodesMapRef.current || !docRef.current) return;
    docRef.current.transact(() => {
      nodesMapRef.current.set(nodeId, { x, y });
    });
  }, []);

  /**
   * Registers a callback for remote node position changes
   */
  const subscribeNodesChange = useCallback((callback) => {
    listenersRef.current.add(callback);
    return () => {
      listenersRef.current.delete(callback);
    };
  }, []);

  return {
    synced,
    updateNodePosition,
    subscribeNodesChange,
    nodesMap: nodesMapRef.current,
    annotationsMap: annotationsMapRef.current,
    ydoc: docRef.current,
    provider: provider || providerRef.current,
  };
};

export default useYjs;
