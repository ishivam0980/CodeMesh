import express from "express";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

import parseRoutes from "./src/routes/parse.routes.js";
import authRoutes from "./src/routes/auth.routes.js";
import roomRoutes from "./src/routes/room.routes.js";
import ragRoutes from "./src/routes/rag.routes.js";
import { initYjsServer } from "./src/collab/yjsServer.js";
import { getColor } from "./src/utils/presenceColors.js";
import { verifyAccessToken } from "./src/utils/token.js";

dotenv.config();

const app = express();
app.set("trust proxy", 1);
const httpServer = http.createServer(app);

const CLIENT_ORIGIN = process.env.CLIENT_URL || "http://localhost:5173";

// ─── Socket.io Setup for User Presence ──────────────────────────────────────
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.set("io", io);

// Middleware for Socket.io Authentication
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error("Authentication token required for presence"));
  }
  try {
    const decoded = verifyAccessToken(token);
    socket.data.user = decoded;
    next();
  } catch (err) {
    return next(new Error("Invalid or expired authentication token"));
  }
});

// Presence In-Memory Store
const roomParticipants = new Map(); // roomId -> Map(socketId, participant)
const roomColorCounter = new Map(); // roomId -> counter
const roomVoiceUsers = new Map(); // roomId -> Map(socketId, voiceUser)

io.on("connection", (socket) => {
  socket.on("join-room", ({ roomId, displayName }) => {
    if (!roomId) return;

    if (!roomColorCounter.has(roomId)) {
      roomColorCounter.set(roomId, 0);
    }
    const colorIndex = roomColorCounter.get(roomId);
    roomColorCounter.set(roomId, colorIndex + 1);
    const color = getColor(colorIndex);

    const userDecoded = socket.data.user || {};
    const userId = userDecoded.id || userDecoded.userId || `guest_${socket.id.slice(0, 5)}`;
    const finalDisplayName = displayName || userDecoded.name || userDecoded.displayName || "Participant";

    const participant = {
      userId,
      socketId: socket.id,
      displayName: finalDisplayName,
      color,
      isGuest: userDecoded.role === "guest",
    };

    if (!roomParticipants.has(roomId)) {
      roomParticipants.set(roomId, new Map());
    }
    roomParticipants.get(roomId).set(socket.id, participant);
    socket.data.roomId = roomId;
    socket.data.participant = participant;

    socket.join(`room:${roomId}`);

    // Send all current participants to newly connected client
    const currentList = Array.from(roomParticipants.get(roomId).values());
    socket.emit("room-participants", currentList);

    // Broadcast new user to all other clients in the room
    socket.to(`room:${roomId}`).emit("user-joined", participant);
  });

  socket.on("cursor-update", ({ roomId, selectedNodeId }) => {
    const participant = socket.data.participant;
    if (!roomId || !participant) return;

    socket.to(`room:${roomId}`).emit("cursor-update", {
      userId: participant.userId,
      socketId: socket.id,
      selectedNodeId,
      displayName: participant.displayName,
      color: participant.color,
    });
  });

  // ─── WebRTC Voice Call Signaling ──────────────────────────────────────────
  socket.on("voice-join", ({ roomId }) => {
    if (!roomId) return;
    const participant = socket.data.participant || {};
    const voiceUser = {
      socketId: socket.id,
      userId: participant.userId || socket.id,
      displayName: participant.displayName || "Participant",
      color: participant.color || "#10b981",
      isMuted: false,
    };

    if (!roomVoiceUsers.has(roomId)) {
      roomVoiceUsers.set(roomId, new Map());
    }

    const currentUsersInCall = Array.from(roomVoiceUsers.get(roomId).values());
    roomVoiceUsers.get(roomId).set(socket.id, voiceUser);

    // Send existing peers in call to newly joined voice peer
    socket.emit("voice-all-users", currentUsersInCall);

    // Notify other peers in room about new voice participant
    socket.to(`room:${roomId}`).emit("voice-user-joined", voiceUser);

    // Update entire room with count of people in voice
    const totalVoiceList = Array.from(roomVoiceUsers.get(roomId).values());
    io.to(`room:${roomId}`).emit("voice-room-status", {
      count: totalVoiceList.length,
      users: totalVoiceList,
    });
  });

  socket.on("voice-signal", ({ to, signal }) => {
    if (!to || !signal) return;
    io.to(to).emit("voice-signal", {
      from: socket.id,
      signal,
      user: socket.data.participant,
    });
  });

  socket.on("voice-mute-toggle", ({ roomId, isMuted }) => {
    if (roomId && roomVoiceUsers.has(roomId)) {
      const vUser = roomVoiceUsers.get(roomId).get(socket.id);
      if (vUser) vUser.isMuted = isMuted;
      socket.to(`room:${roomId}`).emit("voice-user-muted", { socketId: socket.id, isMuted });
    }
  });

  socket.on("voice-speaking", ({ roomId, isSpeaking }) => {
    if (roomId) {
      socket.to(`room:${roomId}`).emit("voice-user-speaking", { socketId: socket.id, isSpeaking });
    }
  });

  const handleVoiceLeave = (roomId, socketId) => {
    if (roomId && roomVoiceUsers.has(roomId)) {
      const roomMap = roomVoiceUsers.get(roomId);
      if (roomMap.has(socketId)) {
        roomMap.delete(socketId);
        socket.to(`room:${roomId}`).emit("voice-user-left", { socketId });

        if (roomMap.size === 0) {
          roomVoiceUsers.delete(roomId);
        }

        const remaining = roomMap.size;
        const totalVoiceList = Array.from(roomMap.values());
        io.to(`room:${roomId}`).emit("voice-room-status", {
          count: remaining,
          users: totalVoiceList,
        });
      }
    }
  };

  socket.on("voice-leave", ({ roomId }) => {
    handleVoiceLeave(roomId, socket.id);
  });

  socket.on("disconnect", () => {
    const roomId = socket.data.roomId;
    const participant = socket.data.participant;

    handleVoiceLeave(roomId, socket.id);

    if (roomId && roomParticipants.has(roomId)) {
      roomParticipants.get(roomId).delete(socket.id);
      if (roomParticipants.get(roomId).size === 0) {
        roomParticipants.delete(roomId);
        roomColorCounter.delete(roomId);
      }

      if (participant) {
        socket.to(`room:${roomId}`).emit("user-left", {
          userId: participant.userId,
          socketId: socket.id,
        });
      }
    }
  });
});

// Initialize Yjs WebSocket Server on the same HTTP server
initYjsServer(httpServer);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ─── MongoDB Connection ───────────────────────────────────────────────────────
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/codemesh");
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
    console.warn("⚠️ Retrying MongoDB connection in 5 seconds...");
    setTimeout(connectDB, 5000);
  }
};

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

// Mounted APIs
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/parse", parseRoutes);
app.use("/api/rag", ragRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("❌ Unhandled error:", err.message);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`🚀 CodeMesh server running on http://localhost:${PORT}`);
    console.log(`📡 Socket.io ready for presence sync`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  });
});

export { io };
