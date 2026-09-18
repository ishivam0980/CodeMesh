import express from "express";
import multer from "multer";
import {
  uploadAndParseZip,
  syncFileAndRegenerateGraph,
} from "../controllers/parse.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

// Configure multer memory storage with 50MB file size limit
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept zip or application/octet-stream or filenames ending with .zip
    const isZip =
      file.mimetype === "application/zip" ||
      file.mimetype === "application/x-zip-compressed" ||
      file.mimetype === "application/octet-stream" ||
      file.originalname.toLowerCase().endsWith(".zip");

    if (isZip) {
      cb(null, true);
    } else {
      cb(new Error("Only ZIP archive files (.zip) are allowed."), false);
    }
  },
});

// Custom upload middleware to catch Multer errors (like file size limit)
const handleUpload = (req, res, next) => {
  const uploadSingle = upload.single("file");

  uploadSingle(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          error: "ZIP file too large. Maximum allowed size is 50MB.",
        });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }

    // Also support if field was named "zip"
    if (!req.file && req.files && req.files.zip) {
      req.file = req.files.zip[0];
    }

    next();
  });
};

/**
 * POST /api/parse/upload
 * Requires registered user authentication.
 * Accepts a ZIP file, parses source code, and returns AST graph & session ID.
 */
router.post("/upload", requireAuth, handleUpload, uploadAndParseZip);

/**
 * POST /api/parse/sync-file
 * Re-parses a single edited file and broadcasts updated AST graph
 */
router.post("/sync-file", syncFileAndRegenerateGraph);

export default router;
