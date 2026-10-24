import mongoose from "mongoose";
import Session from "../models/Session.model.js";
import {
  ensureSessionEmbedded,
  explainNode,
  askQuestion,
  syncFileRagVectors,
} from "../services/rag/ragQuery.js";
import { collectionExists } from "../services/rag/vectorStore.js";

/**
 * Embeds a codebase session into ChromaDB
 * POST /api/rag/embed
 */
export const embedSession = async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ error: "sessionId is required." });
    }

    let files = [];
    if (mongoose.connection.readyState === 1) {
      try {
        const session = await Session.findOne({ sessionId }).maxTimeMS(3000);
        files = session?.files || [];
      } catch (err) {
        console.warn("[WARN] Session lookup failed during embed:", err.message);
      }
    }

    const alreadyEmbedded = await collectionExists(sessionId);
    if (alreadyEmbedded) {
      return res.json({ success: true, cached: true });
    }

    await ensureSessionEmbedded(sessionId, files);
    return res.json({ success: true, filesCount: files.length });
  } catch (error) {
    console.error("❌ embedSession error:", error.message);
    return res.status(500).json({ error: error.message || "Failed to embed session." });
  }
};

/**
 * Generates an AI explanation for a selected AST node
 * POST /api/rag/explain
 */
export const explain = async (req, res) => {
  try {
    const { sessionId, node } = req.body;
    if (!sessionId) {
      return res.status(400).json({ error: "sessionId is required." });
    }
    if (!node) {
      return res.status(400).json({ error: "node object is required." });
    }

    let files = [];
    if (mongoose.connection.readyState === 1) {
      try {
        const session = await Session.findOne({ sessionId }).maxTimeMS(3000);
        files = session?.files || [];
      } catch (err) {
        console.warn("[WARN] Session lookup failed during explain:", err.message);
      }
    }

    const explanation = await explainNode(sessionId, node, files);
    return res.json({ explanation });
  } catch (error) {
    console.error("❌ explain error:", error.message);
    return res.status(500).json({
      explanation: "Could not load codebase context. Please try re-uploading.",
      error: error.message,
    });
  }
};

/**
 * Answers questions about the codebase
 * POST /api/rag/ask
 */
export const ask = async (req, res) => {
  try {
    const { sessionId, question } = req.body;
    if (!sessionId) {
      return res.status(400).json({ error: "sessionId is required." });
    }
    if (!question || !question.trim()) {
      return res.status(400).json({ error: "Question cannot be empty." });
    }

    let files = [];
    if (mongoose.connection.readyState === 1) {
      try {
        const session = await Session.findOne({ sessionId }).maxTimeMS(3000);
        files = session?.files || [];
      } catch (err) {
        console.warn("[WARN] Session lookup failed during ask:", err.message);
      }
    }

    const answer = await askQuestion(sessionId, question.trim(), files);
    return res.json({ answer });
  } catch (error) {
    console.error("❌ ask error:", error.message);
    return res.status(500).json({
      answer: "An error occurred while answering your question. Please try again.",
      error: error.message,
    });
  }
};

/**
 * Selectively invalidates and re-embeds vectors for a single modified file in ChromaDB
 * POST /api/rag/sync-file
 */
export const syncFileRag = async (req, res) => {
  try {
    const { sessionId, filePath, content } = req.body;
    if (!sessionId || !filePath || content === undefined) {
      return res.status(400).json({ error: "sessionId, filePath, and content are required." });
    }

    const result = await syncFileRagVectors(sessionId, { path: filePath, content });
    return res.json({ success: true, ...result });
  } catch (error) {
    console.error("❌ syncFileRag error:", error.message);
    return res.status(500).json({ error: error.message || "Failed to sync file vectors." });
  }
};

export default {
  embedSession,
  explain,
  ask,
  syncFileRag,
};
