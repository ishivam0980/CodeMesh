import bcrypt from "bcryptjs";
import { validationResult } from "express-validator";
import User from "../models/User.model.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/token.js";

const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

/**
 * POST /api/auth/register
 */
export const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { name, email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      refreshTokens: [],
    });

    const accessToken = signAccessToken({
      id: user._id,
      email: user.email,
      name: user.name,
    });
    const refreshToken = signRefreshToken({ id: user._id });

    user.refreshTokens.push(refreshToken);
    await user.save();

    res.cookie("refreshToken", refreshToken, COOKIE_OPTIONS);

    return res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      accessToken,
    });
  } catch (error) {
    console.error("❌ Registration error:", error);
    return res.status(500).json({ error: "Failed to register account." });
  }
};

/**
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const accessToken = signAccessToken({
      id: user._id,
      email: user.email,
      name: user.name,
    });
    const refreshToken = signRefreshToken({ id: user._id });

    // Keep up to 10 active refresh tokens atomically
    await User.updateOne(
      { _id: user._id },
      {
        $push: {
          refreshTokens: {
            $each: [refreshToken],
            $slice: -10,
          },
        },
      }
    );

    res.cookie("refreshToken", refreshToken, COOKIE_OPTIONS);

    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      accessToken,
    });
  } catch (error) {
    console.error("❌ Login error:", error);
    return res.status(500).json({ error: "Failed to log in." });
  }
};

/**
 * POST /api/auth/refresh
 */
export const refresh = async (req, res) => {
  try {
    const incomingRefreshToken = req.cookies?.refreshToken;
    if (!incomingRefreshToken) {
      return res.status(401).json({ error: "No refresh token provided." });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(incomingRefreshToken);
    } catch (err) {
      res.clearCookie("refreshToken", COOKIE_OPTIONS);
      return res.status(401).json({ error: "Refresh token expired or invalid." });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      res.clearCookie("refreshToken", COOKIE_OPTIONS);
      return res.status(401).json({ error: "User no longer exists." });
    }

    if (!user.refreshTokens.includes(incomingRefreshToken)) {
      res.clearCookie("refreshToken", COOKIE_OPTIONS);
      return res.status(401).json({ error: "Session expired or already refreshed. Please log in." });
    }

    // Rotate refresh token atomically
    const newAccessToken = signAccessToken({
      id: user._id,
      email: user.email,
      name: user.name,
    });
    const newRefreshToken = signRefreshToken({ id: user._id });

    // Atomic update to avoid Mongoose VersionError
    await User.updateOne(
      { _id: user._id },
      {
        $pull: { refreshTokens: incomingRefreshToken },
      }
    );
    await User.updateOne(
      { _id: user._id },
      {
        $push: {
          refreshTokens: {
            $each: [newRefreshToken],
            $slice: -10,
          },
        },
      }
    );

    res.cookie("refreshToken", newRefreshToken, COOKIE_OPTIONS);

    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      accessToken: newAccessToken,
    });
  } catch (error) {
    console.error("❌ Refresh token error:", error);
    return res.status(500).json({ error: "Failed to refresh token." });
  }
};

/**
 * POST /api/auth/logout
 */
export const logout = async (req, res) => {
  try {
    const incomingRefreshToken = req.cookies?.refreshToken;
    if (incomingRefreshToken) {
      await User.updateOne(
        { refreshTokens: incomingRefreshToken },
        { $pull: { refreshTokens: incomingRefreshToken } }
      );
    }

    res.clearCookie("refreshToken", COOKIE_OPTIONS);
    return res.json({ message: "Logged out successfully." });
  } catch (error) {
    console.error("❌ Logout error:", error);
    return res.status(500).json({ error: "Failed to log out." });
  }
};

/**
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  return res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
    },
  });
};

export default {
  register,
  login,
  refresh,
  logout,
  getMe,
};

