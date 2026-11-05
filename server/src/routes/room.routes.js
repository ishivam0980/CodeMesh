import express from "express";
import {
  createRoom,
  joinGuest,
  getRoom,
  getMyRooms,
  deleteRoom,
} from "../controllers/room.controller.js";
import { requireAuth, requireRoomAccess } from "../middleware/auth.middleware.js";
import annotationRoutes from "./annotation.routes.js";

const router = express.Router();

// Mount room annotations sub-routes (/api/rooms/:roomId/annotations)
router.use("/:roomId/annotations", annotationRoutes);

// Protected room creation & user room management
router.post("/", requireAuth, createRoom);
router.get("/mine", requireAuth, getMyRooms);
router.delete("/:roomId", requireAuth, deleteRoom);

// Public guest join endpoint
router.post("/:roomId/join-guest", joinGuest);

// Room viewing endpoint (accepts either logged-in user or guest with valid guestToken)
router.get("/:roomId", requireRoomAccess, getRoom);

export default router;

