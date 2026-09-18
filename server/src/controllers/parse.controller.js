import path from "path";
import { v4 as uuidv4 } from "uuid";
import {
  parseCodebaseZip,
  cleanupTempDir,
  parseJavaScript,
  parsePython,
  buildGraph,
} from "../services/parser/index.js";
import Session from "../models/Session.model.js";
import { ensureSessionEmbedded, syncFileRagVectors } from "../services/rag/ragQuery.js";

/**
 * Controller to handle ZIP upload, code parsing, AST graph generation, and session creation
 */
export const uploadAndParseZip = async (req, res) => {
  let tempDirToClean = null;

  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        error: "Please upload a ZIP file containing your project source code.",
      });
    }

    const zipBuffer = req.file.buffer;

    // Orchestrate ZIP extraction, parsing and graph construction
    const { nodes, edges, files, tempDir } = await parseCodebaseZip(zipBuffer);
    tempDirToClean = tempDir;

    const sessionId = uuidv4();

    // Persist session to MongoDB
    try {
      await Session.create({
        sessionId,
        files,
        nodes,
        edges,
      });

      // Background embedding into ChromaDB (do not await, keep ZIP response instant)
      ensureSessionEmbedded(sessionId, files).catch((embedErr) => {
        console.warn("[WARN] Background embedding task failed:", embedErr.message);
      });
    } catch (dbError) {
      console.error("[WARN] Failed to persist session to MongoDB:", dbError.message);
      // If DB error occurs (e.g. cluster offline), still return graph so client or tests can proceed
    }

    // Always clean up temp directory after successful processing
    await cleanupTempDir(tempDirToClean);
    tempDirToClean = null;

    return res.status(200).json({
      sessionId,
      nodes,
      edges,
      files,
    });
  } catch (error) {
    if (tempDirToClean) {
      await cleanupTempDir(tempDirToClean);
    }

    const statusCode = error.statusCode || 500;
    console.error("[ERROR] Parse controller failed:", error.message);

    return res.status(statusCode).json({
      error: error.message || "Failed to process and parse uploaded ZIP file.",
    });
  }
};

/**
 * Controller to re-parse a single edited file, update AST graph, and broadcast to room
 */
export const syncFileAndRegenerateGraph = async (req, res) => {
  try {
    const { sessionId, roomId, filePath, content } = req.body;

    if (!sessionId || !filePath || content === undefined) {
      return res.status(400).json({
        error: "sessionId, filePath, and content are required.",
      });
    }

    // 1. Fetch Session from MongoDB
    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ error: "Session not found." });
    }

    // 2. Update the file content in session.files
    const normTarget = filePath.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    let targetFile = null;

    for (const f of session.files) {
      const normPath = f.path.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
      if (normPath === normTarget || normPath.endsWith(normTarget) || normTarget.endsWith(normPath)) {
        f.content = content;
        targetFile = f;
        break;
      }
    }

    if (!targetFile) {
      targetFile = { path: filePath, content };
      session.files.push(targetFile);
    }

    const canonicalPath = targetFile.path;

    // 3. Re-parse session's source files through Tree-sitter
    const parsedFiles = [];
    for (const file of session.files) {
      const ext = path.extname(file.path).toLowerCase();
      let parsedData = { functions: [], classes: [], calls: [], imports: [] };

      if (ext === ".py") {
        parsedData = parsePython(file.content, file.path);
      } else if ([".js", ".ts", ".jsx", ".tsx"].includes(ext)) {
        parsedData = parseJavaScript(file.content, file.path);
      } else {
        continue;
      }

      parsedFiles.push({
        filePath: file.path,
        content: file.content,
        ...parsedData,
      });
    }

    // 4. Rebuild AST Graph (nodes and edges)
    const { nodes: newNodes, edges: newEdges } = buildGraph(parsedFiles);

    // 5. Update session in MongoDB
    session.nodes = newNodes;
    session.edges = newEdges;
    await session.save();

    // 6. Calculate metrics
    const metrics = {
      totalFunctions: newNodes.filter((n) => n.type === "function").length,
      totalClasses: newNodes.filter((n) => n.type === "class").length,
      totalFiles: newNodes.filter((n) => n.type === "file").length,
    };

    // 7. Broadcast via Socket.io to room if roomId provided
    if (roomId) {
      const io = req.app.get("io");
      if (io) {
        io.to(`room:${roomId}`).emit("graph-updated", {
          nodes: newNodes,
          edges: newEdges,
          files: session.files,
          metrics,
        });
      }
    }

    // 8. Dynamic RAG update: asynchronously invalidate stale vector chunks and embed new content
    syncFileRagVectors(sessionId, { path: canonicalPath, content })
      .then((ragRes) => {
        if (roomId && ragRes.success) {
          const io = req.app.get("io");
          if (io) {
            io.to(`room:${roomId}`).emit("rag-updated", {
              filePath: canonicalPath,
              chunksCount: ragRes.count,
            });
          }
        }
      })
      .catch((ragErr) => {
        console.warn(`[WARN] Background RAG sync failed for ${canonicalPath}:`, ragErr.message);
      });

    return res.status(200).json({
      success: true,
      nodes: newNodes,
      edges: newEdges,
      files: session.files,
      metrics,
      ragSync: "triggered",
    });
  } catch (error) {
    console.error("❌ syncFileAndRegenerateGraph error:", error);
    return res.status(500).json({
      error: error.message || "Failed to sync file and regenerate graph.",
    });
  }
};

export default {
  uploadAndParseZip,
  syncFileAndRegenerateGraph,
};

