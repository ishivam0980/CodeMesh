import { useState, useEffect, useCallback, useRef } from "react";
import api from "../utils/api.js";

/**
 * Hook to manage room annotations with MongoDB persistence and Yjs real-time sync
 * @param {{ roomId: string, token: string, ydoc: any }} params
 */
export const useAnnotations = ({ roomId, token, ydoc }) => {
  const [annotations, setAnnotations] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 1. Fetch initial annotations from MongoDB
  const fetchAnnotations = useCallback(async () => {
    if (!roomId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/api/rooms/${roomId}/annotations`);
      const remoteGrouped = response.data?.annotations || {};
      setAnnotations(remoteGrouped);

      // If Yjs doc is available, hydrate any missing entries into Yjs annotationsMap
      if (ydoc) {
        const annotationsMap = ydoc.getMap("annotations");
        ydoc.transact(() => {
          Object.entries(remoteGrouped).forEach(([nodeId, list]) => {
            if (!annotationsMap.has(nodeId)) {
              annotationsMap.set(nodeId, list);
            }
          });
        });
      }
    } catch (err) {
      console.error("❌ Failed to fetch annotations from MongoDB:", err.message);
      setError(err.response?.data?.error || err.message || "Failed to load annotations.");
    } finally {
      setLoading(false);
    }
  }, [roomId, ydoc]);

  useEffect(() => {
    fetchAnnotations();
  }, [fetchAnnotations]);

  // 2. Observe Yjs annotationsMap for real-time collaboration updates
  useEffect(() => {
    if (!ydoc) return;

    const annotationsMap = ydoc.getMap("annotations");

    const handleAnnotationsChange = (event) => {
      // Ignore local transactions initiated by our own action
      if (event.transaction.local) return;

      setAnnotations((prev) => {
        const next = { ...prev };
        let changed = false;

        event.keysChanged.forEach((nodeId) => {
          const remoteList = annotationsMap.get(nodeId);
          if (remoteList) {
            next[nodeId] = remoteList;
            changed = true;
          }
        });

        return changed ? next : prev;
      });
    };

    annotationsMap.observe(handleAnnotationsChange);

    return () => {
      annotationsMap.unobserve(handleAnnotationsChange);
    };
  }, [ydoc]);

  // 3. Add an annotation (MongoDB POST + Yjs Map sync)
  const addAnnotation = useCallback(
    async (nodeId, nodeLabel, text) => {
      if (!roomId) throw new Error("Room ID is required.");
      if (!nodeId) throw new Error("Node ID is required.");
      if (!text || !text.trim()) throw new Error("Annotation cannot be empty.");

      try {
        const response = await api.post(`/api/rooms/${roomId}/annotations`, {
          nodeId,
          nodeLabel,
          text: text.trim(),
        });

        const savedAnnotation = response.data?.annotation;
        if (!savedAnnotation) {
          throw new Error("No annotation returned from server.");
        }

        // Update local React state immediately
        setAnnotations((prev) => {
          const currentList = prev[nodeId] || [];
          const exists = currentList.some((a) => a._id === savedAnnotation._id);
          if (exists) return prev;
          return {
            ...prev,
            [nodeId]: [...currentList, savedAnnotation],
          };
        });

        // Broadcast to collaborators via Yjs CRDT map
        if (ydoc) {
          const annotationsMap = ydoc.getMap("annotations");
          ydoc.transact(() => {
            const currentList = annotationsMap.get(nodeId) || [];
            const exists = currentList.some((a) => a._id === savedAnnotation._id);
            if (!exists) {
              annotationsMap.set(nodeId, [...currentList, savedAnnotation]);
            }
          });
        }

        return savedAnnotation;
      } catch (err) {
        console.error("❌ Failed to create annotation:", err);
        throw err;
      }
    },
    [roomId, ydoc]
  );

  const getNodeAnnotations = useCallback(
    (nodeId) => {
      return annotations[nodeId] || [];
    },
    [annotations]
  );

  // 4. Update an existing annotation
  const updateAnnotation = useCallback(
    async (nodeId, annotationId, newText) => {
      if (!roomId) throw new Error("Room ID is required.");
      if (!annotationId) throw new Error("Annotation ID is required.");
      if (!newText || !newText.trim()) throw new Error("Annotation cannot be empty.");

      try {
        const response = await api.put(`/api/rooms/${roomId}/annotations/${annotationId}`, {
          text: newText.trim(),
        });

        const updatedAnnotation = response.data?.annotation;
        if (!updatedAnnotation) {
          throw new Error("No updated annotation returned.");
        }

        // Update local React state
        setAnnotations((prev) => {
          const list = prev[nodeId] || [];
          return {
            ...prev,
            [nodeId]: list.map((a) => (a._id === annotationId ? updatedAnnotation : a)),
          };
        });

        // Broadcast to collaborators via Yjs
        if (ydoc) {
          const annotationsMap = ydoc.getMap("annotations");
          ydoc.transact(() => {
            const list = annotationsMap.get(nodeId) || [];
            annotationsMap.set(
              nodeId,
              list.map((a) => (a._id === annotationId ? updatedAnnotation : a))
            );
          });
        }

        return updatedAnnotation;
      } catch (err) {
        console.error("❌ Failed to update annotation:", err);
        throw err;
      }
    },
    [roomId, ydoc]
  );

  // 5. Delete an annotation
  const deleteAnnotation = useCallback(
    async (nodeId, annotationId) => {
      if (!roomId) throw new Error("Room ID is required.");
      if (!annotationId) throw new Error("Annotation ID is required.");

      try {
        await api.delete(`/api/rooms/${roomId}/annotations/${annotationId}`);

        // Update local React state
        setAnnotations((prev) => {
          const list = prev[nodeId] || [];
          return {
            ...prev,
            [nodeId]: list.filter((a) => a._id !== annotationId),
          };
        });

        // Broadcast removal to collaborators via Yjs
        if (ydoc) {
          const annotationsMap = ydoc.getMap("annotations");
          ydoc.transact(() => {
            const list = annotationsMap.get(nodeId) || [];
            annotationsMap.set(
              nodeId,
              list.filter((a) => a._id !== annotationId)
            );
          });
        }

        return true;
      } catch (err) {
        console.error("❌ Failed to delete annotation:", err);
        throw err;
      }
    },
    [roomId, ydoc]
  );

  return {
    annotations,
    loading,
    error,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    getNodeAnnotations,
    refetchAnnotations: fetchAnnotations,
  };
};

export default useAnnotations;
