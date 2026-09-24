import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api.js";
import { transformGraphData } from "../utils/graphTransform.js";

/**
 * Custom hook managing codebase ZIP upload, graph data transformation, and session navigation
 */
export const useGraphData = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [graphData, setGraphData] = useState({
    sessionId: null,
    nodes: [],
    edges: [],
    files: [],
  });
  const navigate = useNavigate();

  const upload = useCallback(
    async (file) => {
      setLoading(true);
      setError(null);

      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await api.post("/api/parse/upload", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        const { sessionId, nodes: rawNodes, edges: rawEdges, files } = response.data;

        // Run Dagre layout transformation
        const { nodes: layoutedNodes, edges: transformedEdges } = transformGraphData(
          rawNodes,
          rawEdges,
          "TB"
        );

        const sessionPayload = {
          sessionId,
          nodes: layoutedNodes,
          edges: transformedEdges,
          files: files || [],
          rawNodes,
          rawEdges,
        };

        setGraphData(sessionPayload);

        // Cache session in sessionStorage for smooth reloads
        try {
          sessionStorage.setItem(`codemesh:${sessionId}`, JSON.stringify(sessionPayload));
        } catch (storageErr) {
          console.warn("[WARN] Could not cache session in sessionStorage:", storageErr.message);
        }

        // Navigate to graph page with state
        navigate(`/graph/${sessionId}`, {
          state: sessionPayload,
        });

        return sessionPayload;
      } catch (err) {
        const message =
          err.response?.data?.error ||
          err.message ||
          "Failed to upload and parse codebase.";
        setError(message);
        throw new Error(message);
      } finally {
        setLoading(false);
      }
    },
    [navigate]
  );

  return {
    upload,
    loading,
    error,
    sessionId: graphData.sessionId,
    nodes: graphData.nodes,
    edges: graphData.edges,
    files: graphData.files,
  };
};

export default useGraphData;
