import { verifyAccessToken } from "../utils/token.js";
import User from "../models/User.model.js";

/**
 * Middleware: Requires a valid access token belonging to a registered user.
 * Rejects guest tokens. Attaches `req.user` if valid.
 */
export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Authentication required. Please log in." });
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired session. Please log in again." });
    }

    if (decoded.role === "guest") {
      return res.status(401).json({ error: "Guest users cannot perform this action. Please log in." });
    }

    const user = await User.findById(decoded.id || decoded.userId).select("-passwordHash");
    if (!user) {
      return res.status(401).json({ error: "User account no longer exists." });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(500).json({ error: "Authentication verification failed." });
  }
};

/**
 * Middleware: Optional authentication. If a valid user token is provided, attaches `req.user`.
 * Never rejects requests.
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const decoded = verifyAccessToken(token);
      if (decoded && decoded.role !== "guest") {
        const user = await User.findById(decoded.id || decoded.userId).select("-passwordHash");
        if (user) {
          req.user = user;
        }
      }
    }
  } catch (err) {
    // Silently ignore auth failure in optional mode
  }
  next();
};

/**
 * Middleware: Requires access to a room specified in `req.params.roomId`.
 * Accepts either a valid registered user token or a guest token matched to the roomId.
 * Attaches `req.actor` as { type: "user" | "guest", id, displayName, isGuest }.
 */
export const requireRoomAccess = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Access denied. Room token or login required." });
    }

    const token = authHeader.split(" ")[1];
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      return res.status(401).json({ error: "Access token is invalid or expired." });
    }

    // Case 1: Guest Token
    if (decoded.role === "guest") {
      if (decoded.roomId !== roomId) {
        return res.status(403).json({ error: "Guest token does not match this room." });
      }

      req.actor = {
        type: "guest",
        id: null,
        displayName: decoded.displayName || "Guest",
        isGuest: true,
      };
      return next();
    }

    // Case 2: Registered User Token
    const user = await User.findById(decoded.id || decoded.userId).select("-passwordHash");
    if (!user) {
      return res.status(401).json({ error: "User account not found." });
    }

    req.user = user;
    req.actor = {
      type: "user",
      id: user._id,
      displayName: user.name,
      isGuest: false,
    };

    next();
  } catch (error) {
    return res.status(500).json({ error: "Failed to verify room access permissions." });
  }
};

export default {
  requireAuth,
  optionalAuth,
  requireRoomAccess,
};

