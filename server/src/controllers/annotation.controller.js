import Annotation from "../models/Annotation.model.js";

/**
 * Creates a new annotation on a node for a room
 * POST /api/rooms/:roomId/annotations
 */
export const createAnnotation = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { nodeId, nodeLabel, text } = req.body;

    if (!nodeId || typeof nodeId !== "string") {
      return res.status(400).json({ error: "Node ID is required." });
    }

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Annotation text cannot be empty." });
    }

    const trimmedText = text.trim();
    if (trimmedText.length > 500) {
      return res.status(400).json({ error: "Annotation text cannot exceed 500 characters." });
    }

    const authorName =
      req.actor?.displayName ||
      req.user?.name ||
      "Collaborator";

    const authorId = req.actor?.id
      ? String(req.actor.id)
      : `guest_${authorName.replace(/\s+/g, "_")}`;

    const annotation = await Annotation.create({
      roomId,
      nodeId,
      nodeLabel: nodeLabel || "",
      authorName,
      authorId,
      text: trimmedText,
      createdAt: new Date(),
    });

    return res.status(201).json({
      message: "Annotation added successfully",
      annotation,
    });
  } catch (error) {
    console.error("❌ createAnnotation error:", error.message);
    return res.status(500).json({ error: "Failed to create annotation." });
  }
};

/**
 * Retrieves all annotations for a room grouped by nodeId
 * GET /api/rooms/:roomId/annotations
 */
export const getAnnotations = async (req, res) => {
  try {
    const { roomId } = req.params;

    const annotations = await Annotation.find({ roomId })
      .sort({ createdAt: 1 })
      .lean();

    // Group annotations by nodeId: { [nodeId]: [annotation, ...] }
    const grouped = {};
    for (const ann of annotations) {
      if (!grouped[ann.nodeId]) {
        grouped[ann.nodeId] = [];
      }
      grouped[ann.nodeId].push(ann);
    }

    return res.json({
      roomId,
      annotations: grouped,
      total: annotations.length,
    });
  } catch (error) {
    console.error("❌ getAnnotations error:", error.message);
    return res.status(500).json({ error: "Failed to fetch annotations." });
  }
};

/**
 * Updates an existing annotation
 * PUT /api/rooms/:roomId/annotations/:annotationId
 */
export const updateAnnotation = async (req, res) => {
  try {
    const { roomId, annotationId } = req.params;
    const { text } = req.body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Annotation text cannot be empty." });
    }

    const trimmedText = text.trim();
    if (trimmedText.length > 500) {
      return res.status(400).json({ error: "Annotation text cannot exceed 500 characters." });
    }

    const annotation = await Annotation.findOne({ _id: annotationId, roomId });
    if (!annotation) {
      return res.status(404).json({ error: "Annotation not found." });
    }

    // Permission check: Author or Room Owner can edit
    const currentActorName = req.actor?.displayName || req.user?.name || "";
    const currentActorId = req.actor?.id ? String(req.actor.id) : `guest_${currentActorName.replace(/\s+/g, "_")}`;
    const isAuthor =
      annotation.authorId === currentActorId ||
      annotation.authorName === currentActorName;

    if (!isAuthor && req.actor?.type !== "owner") {
      // Also allow if room owner
      const Room = (await import("../models/Room.model.js")).default;
      const room = await Room.findOne({ roomId });
      const isOwner = room && req.user && String(room.owner) === String(req.user._id);

      if (!isOwner) {
        return res.status(403).json({ error: "You can only edit your own annotations." });
      }
    }

    annotation.text = trimmedText;
    annotation.updatedAt = new Date();
    await annotation.save();

    return res.json({
      message: "Annotation updated successfully",
      annotation,
    });
  } catch (error) {
    console.error("❌ updateAnnotation error:", error.message);
    return res.status(500).json({ error: "Failed to update annotation." });
  }
};

/**
 * Deletes an annotation
 * DELETE /api/rooms/:roomId/annotations/:annotationId
 */
export const deleteAnnotation = async (req, res) => {
  try {
    const { roomId, annotationId } = req.params;

    const annotation = await Annotation.findOne({ _id: annotationId, roomId });
    if (!annotation) {
      return res.status(404).json({ error: "Annotation not found." });
    }

    // Permission check: Author or Room Owner can delete
    const currentActorName = req.actor?.displayName || req.user?.name || "";
    const currentActorId = req.actor?.id ? String(req.actor.id) : `guest_${currentActorName.replace(/\s+/g, "_")}`;
    const isAuthor =
      annotation.authorId === currentActorId ||
      annotation.authorName === currentActorName;

    if (!isAuthor) {
      const Room = (await import("../models/Room.model.js")).default;
      const room = await Room.findOne({ roomId });
      const isOwner = room && req.user && String(room.owner) === String(req.user._id);

      if (!isOwner) {
        return res.status(403).json({ error: "You can only delete your own annotations." });
      }
    }

    const nodeId = annotation.nodeId;
    await Annotation.findByIdAndDelete(annotationId);

    return res.json({
      message: "Annotation deleted successfully",
      deletedId: annotationId,
      nodeId,
    });
  } catch (error) {
    console.error("❌ deleteAnnotation error:", error.message);
    return res.status(500).json({ error: "Failed to delete annotation." });
  }
};

export default {
  createAnnotation,
  getAnnotations,
  updateAnnotation,
  deleteAnnotation,
};
