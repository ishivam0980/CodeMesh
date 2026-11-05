import express from "express";
import {
  createAnnotation,
  getAnnotations,
  updateAnnotation,
  deleteAnnotation,
} from "../controllers/annotation.controller.js";
import { requireRoomAccess } from "../middleware/auth.middleware.js";

const router = express.Router({ mergeParams: true });

// Require room access (either logged-in user or guest with valid guest token for this room)
router.post("/", requireRoomAccess, createAnnotation);
router.get("/", requireRoomAccess, getAnnotations);
router.put("/:annotationId", requireRoomAccess, updateAnnotation);
router.delete("/:annotationId", requireRoomAccess, deleteAnnotation);

export default router;
