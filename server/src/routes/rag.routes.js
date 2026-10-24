import express from "express";
import { embedSession, explain, ask, syncFileRag } from "../controllers/rag.controller.js";
import { optionalAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

// All RAG endpoints support optional auth (accessible for guests and registered users)
router.post("/embed", optionalAuth, embedSession);
router.post("/explain", optionalAuth, explain);
router.post("/ask", optionalAuth, ask);
router.post("/sync-file", optionalAuth, syncFileRag);

export default router;
