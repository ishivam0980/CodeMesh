import { nanoid } from "nanoid";
import Room from "../models/Room.model.js";
import Session from "../models/Session.model.js";
import { signGuestToken } from "../utils/token.js";

/**
 * POST /api/rooms
 * Creates a room for an uploaded session (Requires registered user)
 */
export const createRoom = async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ error: "sessionId is required to create a room." });
    }

    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ error: "Codebase session not found or expired." });
    }

    const roomId = nanoid(10);
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const shareLink = `${clientUrl}/room/${roomId}`;

    const room = new Room({
      roomId,
      sessionId,
      owner: req.user._id,
      participants: [
        {
          userId: req.user._id,
          displayName: req.user.name,
          isGuest: false,
          joinedAt: new Date(),
        },
      ],
    });

    await room.save();

    return res.status(201).json({
      roomId,
      shareLink,
      sessionId,
      createdAt: room.createdAt,
    });
  } catch (error) {
    console.error("❌ Create room error:", error);
    return res.status(500).json({ error: "Failed to create room." });
  }
};

/**
 * POST /api/rooms/:roomId/join-guest
 * Public endpoint allowing anyone with the link to join as a guest
 */
export const joinGuest = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { displayName } = req.body;

    const trimmedName = (displayName || "").trim();
    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 30) {
      return res.status(400).json({ error: "Display name must be between 2 and 30 characters." });
    }

    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ error: "Room not found or has expired." });
    }

    // Add guest participant
    room.participants.push({
      userId: null,
      displayName: trimmedName,
      isGuest: true,
      joinedAt: new Date(),
    });
    await room.save();

    const guestToken = signGuestToken({ roomId, displayName: trimmedName });

    return res.json({
      guestToken,
      roomId,
      displayName: trimmedName,
    });
  } catch (error) {
    console.error("❌ Join guest error:", error);
    return res.status(500).json({ error: "Failed to join room as guest." });
  }
};

/**
 * GET /api/rooms/:roomId
 * Fetches room details & session graph data (requires registered user or guest access)
 */
export const getRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findOne({ roomId }).populate("owner", "name email");
    if (!room) {
      return res.status(404).json({ error: "Room not found or has expired." });
    }

    // If a logged-in user joined and isn't already recorded in participants, register them
    if (req.user) {
      const alreadyIn = room.participants.some(
        (p) => p.userId && p.userId.toString() === req.user._id.toString()
      );
      if (!alreadyIn) {
        room.participants.push({
          userId: req.user._id,
          displayName: req.user.name,
          isGuest: false,
          joinedAt: new Date(),
        });
        await room.save();
      }
    }

    const session = await Session.findOne({ sessionId: room.sessionId });
    if (!session) {
      return res.status(404).json({ error: "Codebase session for this room is missing or expired." });
    }

    return res.json({
      room: {
        roomId: room.roomId,
        owner: {
          id: room.owner?._id,
          name: room.owner?.name || "CodeMesh User",
          email: room.owner?.email,
        },
        participants: room.participants,
        createdAt: room.createdAt,
      },
      session: {
        sessionId: session.sessionId,
        nodes: session.nodes,
        edges: session.edges,
        files: session.files,
      },
      actor: req.actor || {
        type: req.user ? "user" : "guest",
        id: req.user ? req.user._id : null,
        displayName: req.user ? req.user.name : "Guest",
      },
    });
  } catch (error) {
    console.error("❌ Get room error:", error);
    return res.status(500).json({ error: "Failed to fetch room details." });
  }
};

/**
 * GET /api/rooms/mine
 * Returns all rooms created by the authenticated user
 */
export const getMyRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ rooms });
  } catch (error) {
    console.error("❌ Get my rooms error:", error);
    return res.status(500).json({ error: "Failed to fetch your rooms." });
  }
};

/**
 * DELETE /api/rooms/:roomId
 * Deletes a room (Owner only)
 */
export const deleteRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ error: "Room not found." });
    }

    if (room.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Only the room owner can delete this room." });
    }

    await Room.deleteOne({ _id: room._id });
    return res.json({ message: "Room deleted successfully." });
  } catch (error) {
    console.error("❌ Delete room error:", error);
    return res.status(500).json({ error: "Failed to delete room." });
  }
};

export default {
  createRoom,
  joinGuest,
  getRoom,
  getMyRooms,
  deleteRoom,
};

