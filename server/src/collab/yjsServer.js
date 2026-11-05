import { WebSocketServer } from "ws";
import { setupWSConnection } from "y-websocket/bin/utils";
import { verifyAccessToken } from "../utils/token.js";
import User from "../models/User.model.js";

/**
 * Initializes Yjs WebSocket server for real-time document CRDT synchronization
 * @param {import("http").Server} httpServer
 */
export const initYjsServer = (httpServer) => {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", async (request, socket, head) => {
    try {
      const host = request.headers.host || "localhost";
      const url = new URL(request.url, `http://${host}`);

      // Only handle requests on /yjs paths
      if (!url.pathname.startsWith("/yjs")) {
        return;
      }

      // Format: /yjs/:roomId
      const pathSegments = url.pathname.split("/").filter(Boolean);
      const roomId = pathSegments[1];

      if (!roomId) {
        socket.write("HTTP/1.1 400 Bad Request\r\n\r\n");
        socket.destroy();
        return;
      }

      // Read token from query string (?token=...)
      const token = url.searchParams.get("token");
      if (!token) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }

      let decoded;
      try {
        decoded = verifyAccessToken(token);
      } catch (err) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }

      if (decoded.role === "guest") {
        if (decoded.roomId !== roomId) {
          socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
          socket.destroy();
          return;
        }
      } else {
        const user = await User.findById(decoded.id || decoded.userId);
        if (!user) {
          socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
          socket.destroy();
          return;
        }
      }

      // Upgrade connection and delegate to y-websocket handler with docName: roomId
      wss.handleUpgrade(request, socket, head, (ws) => {
        setupWSConnection(ws, request, { docName: roomId });
      });
    } catch (err) {
      console.error("❌ Yjs WebSocket upgrade error:", err.message);
      socket.write("HTTP/1.1 500 Internal Server Error\r\n\r\n");
      socket.destroy();
    }
  });

  console.log("📡 Yjs WebSocket CRDT server initialized on /yjs/:roomId");
  return wss;
};

export default initYjsServer;
