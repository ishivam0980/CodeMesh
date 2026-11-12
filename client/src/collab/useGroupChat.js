import { useState, useEffect, useCallback, useRef } from "react";
import api from "../utils/api.js";

/**
 * Hook to manage real-time group chat synchronized via Yjs shared map
 * @param {{ ydoc: any, sessionId: string, currentUser: { name: string, color: string } }} params
 */
export const useGroupChat = ({ ydoc, sessionId, currentUser = {} }) => {
  const [messages, setMessages] = useState([]);
  const mapRef = useRef(null);

  // Synchronize local messages state from Yjs groupChat map
  const syncFromMap = useCallback((map) => {
    if (!map) return;
    const items = [];
    map.forEach((value) => {
      if (value && typeof value === "object") {
        items.push(value);
      }
    });

    items.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    setMessages(items);
  }, []);

  useEffect(() => {
    if (!ydoc) {
      setMessages([]);
      return;
    }

    const groupChatMap = ydoc.getMap("groupChat");
    mapRef.current = groupChatMap;

    // Initial read for late joiners
    syncFromMap(groupChatMap);

    const handleMapChange = () => {
      syncFromMap(groupChatMap);
    };

    groupChatMap.observe(handleMapChange);

    return () => {
      groupChatMap.unobserve(handleMapChange);
      mapRef.current = null;
    };
  }, [ydoc, syncFromMap]);

  // Checks if AI is currently answering any pending message in the room
  const isAIBusy = messages.some((m) => m.status === "pending");

  /**
   * Sends a group message, broadcasts 'pending' state over Yjs, queries AI, and updates with response
   */
  const sendGroupMessage = useCallback(
    async (question, targetSessionId) => {
      const sessId = targetSessionId || sessionId;
      if (!sessId) throw new Error("Session ID is required.");
      if (!question || !question.trim()) throw new Error("Question cannot be empty.");
      if (!mapRef.current || !ydoc) {
        throw new Error("Yjs shared document is not initialized.");
      }

      const map = mapRef.current;
      const now = Date.now();
      const uniqueId = `msg_${now}_${Math.random().toString(36).slice(2, 7)}`;

      const messageObj = {
        id: uniqueId,
        authorName: currentUser.name || "Collaborator",
        authorColor: currentUser.color || "#58a6ff",
        question: question.trim(),
        answer: null,
        status: "pending",
        timestamp: now,
      };

      // 1. Broadcast pending message to all room peers
      ydoc.transact(() => {
        map.set(uniqueId, messageObj);
      });

      // 2. Request AI answer from backend RAG pipeline
      try {
        const res = await api.post("/api/rag/ask", {
          sessionId: sessId,
          question: question.trim(),
        });

        const answerText = res.data?.answer || "No response received.";

        // 3. Update message status to done with the generated answer
        ydoc.transact(() => {
          map.set(uniqueId, {
            ...messageObj,
            answer: answerText,
            status: "done",
          });
        });

        return answerText;
      } catch (err) {
        const errorMsg =
          err.response?.data?.answer ||
          err.response?.data?.error ||
          err.message ||
          "Failed to generate answer. Please try again.";

        ydoc.transact(() => {
          map.set(uniqueId, {
            ...messageObj,
            answer: errorMsg,
            status: "error",
          });
        });

        throw err;
      }
    },
    [sessionId, ydoc, currentUser]
  );

  return {
    messages,
    isAIBusy,
    sendGroupMessage,
  };
};

export default useGroupChat;
