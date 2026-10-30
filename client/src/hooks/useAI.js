import { useState, useCallback, useEffect } from "react";
import api from "../utils/api.js";

/**
 * Hook to manage AI node explanations and codebase Q&A API calls
 */
export const useAI = ({ sessionId, selectedNode } = {}) => {
  const [explanation, setExplanation] = useState("");
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState(null);

  /**
   * Requests an AI explanation for an AST node
   */
  const explainNode = useCallback(
    async (targetSessionId, node) => {
      const sessId = targetSessionId || sessionId;
      if (!sessId || !node) return;

      setExplainLoading(true);
      setExplainError(null);

      try {
        const res = await api.post("/api/rag/explain", {
          sessionId: sessId,
          node,
        });

        const text = res.data?.explanation || "No explanation provided.";
        setExplanation(text);
        return text;
      } catch (err) {
        const msg =
          err.response?.data?.error ||
          err.response?.data?.explanation ||
          err.message ||
          "Failed to load explanation.";
        setExplainError(msg);
        setExplanation("");
        throw err;
      } finally {
        setExplainLoading(false);
      }
    },
    [sessionId]
  );

  /**
   * Automatically triggers an explanation when selectedNode changes
   */
  useEffect(() => {
    if (sessionId && selectedNode) {
      explainNode(sessionId, selectedNode).catch(() => {});
    } else {
      setExplanation("");
      setExplainError(null);
    }
  }, [sessionId, selectedNode, explainNode]);

  /**
   * Directly asks a question to the codebase RAG system
   */
  const askQuestion = useCallback(
    async (targetSessionId, question) => {
      const sessId = targetSessionId || sessionId;
      if (!sessId) throw new Error("Session ID is required.");
      if (!question || !question.trim()) throw new Error("Question cannot be empty.");

      const res = await api.post("/api/rag/ask", {
        sessionId: sessId,
        question: question.trim(),
      });

      return res.data?.answer || "No response received.";
    },
    [sessionId]
  );

  return {
    explanation,
    explainLoading,
    explainError,
    explainNode,
    askQuestion,
  };
};

export default useAI;
