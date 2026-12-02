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
 * Issues access + refresh JWTs, persists refresh token atomically (capped at 10),
 * sets cross-site httpOnly cookie, and returns serialized user payload.
 */
const issueSessionResponse = async (res, user, statusCode = 200) => {
  const accessToken = signAccessToken({
    id: user._id,
    email: user.email,
    name: user.name,
  });
  const refreshToken = signRefreshToken({ id: user._id });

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

  return res.status(statusCode).json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar || "",
    },
    accessToken,
  });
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
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      authProvider: "local",
      refreshTokens: [],
    });

    return await issueSessionResponse(res, user, 201);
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

    if (!user.passwordHash) {
      return res.status(400).json({
        error: "This account uses Google Sign-In. Please continue with Google.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    return await issueSessionResponse(res, user, 200);
  } catch (error) {
    console.error("❌ Login error:", error);
    return res.status(500).json({ error: "Failed to log in." });
  }
};

/**
 * POST /api/auth/google
 * Verifies a Google OAuth2 access token (or ID token), links/creates the user, and issues session JWTs.
 */
export const googleAuth = async (req, res) => {
  try {
    const { accessToken: googleAccessToken, idToken } = req.body || {};

    if (!googleAccessToken && !idToken) {
      return res.status(400).json({ error: "Google authentication token is required." });
    }

    const expectedClientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
    let googleProfile = null;

    if (googleAccessToken) {
      const [tokenInfoRes, userInfoRes] = await Promise.all([
        fetch(`https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(googleAccessToken)}`),
        fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${googleAccessToken}` },
        }),
      ]);

      if (!tokenInfoRes.ok || !userInfoRes.ok) {
        return res.status(401).json({ error: "Invalid or expired Google session. Please try again." });
      }

      const tokenInfo = await tokenInfoRes.json();
      const userInfo = await userInfoRes.json();

      const audience = tokenInfo.azp || tokenInfo.aud;
      if (expectedClientId && audience && audience !== expectedClientId) {
        return res.status(401).json({ error: "Google token client mismatch." });
      }

      const isVerified = tokenInfo.email_verified === "true" || tokenInfo.email_verified === true || userInfo.email_verified === true;
      if (!isVerified || !userInfo.email) {
        return res.status(401).json({ error: "Google account email is not verified." });
      }

      googleProfile = {
        sub: userInfo.sub,
        email: userInfo.email.toLowerCase().trim(),
        name: (userInfo.name || userInfo.email.split("@")[0]).trim(),
        picture: userInfo.picture || "",
      };
    } else {
      const tokenInfoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
      );
      if (!tokenInfoRes.ok) {
        return res.status(401).json({ error: "Invalid or expired Google credential." });
      }
      const tokenInfo = await tokenInfoRes.json();

      if (expectedClientId && tokenInfo.aud !== expectedClientId) {
        return res.status(401).json({ error: "Google credential audience mismatch." });
      }

      const isVerified = tokenInfo.email_verified === "true" || tokenInfo.email_verified === true;
      if (!isVerified || !tokenInfo.email) {
        return res.status(401).json({ error: "Google account email is not verified." });
      }

      googleProfile = {
        sub: tokenInfo.sub,
        email: tokenInfo.email.toLowerCase().trim(),
        name: (tokenInfo.name || tokenInfo.email.split("@")[0]).trim(),
        picture: tokenInfo.picture || "",
      };
    }

    let user = await User.findOne({
      $or: [{ googleId: googleProfile.sub }, { email: googleProfile.email }],
    });

    if (!user) {
      user = await User.create({
        name: googleProfile.name,
        email: googleProfile.email,
        googleId: googleProfile.sub,
        authProvider: "google",
        avatar: googleProfile.picture,
        refreshTokens: [],
      });
    } else {
      const updates = {};
      if (!user.googleId) updates.googleId = googleProfile.sub;
      if (!user.avatar && googleProfile.picture) updates.avatar = googleProfile.picture;
      if (Object.keys(updates).length > 0) {
        await User.updateOne({ _id: user._id }, { $set: updates });
        Object.assign(user, updates);
      }
    }

    return await issueSessionResponse(res, user, 200);
  } catch (error) {
    console.error("❌ Google OAuth error:", error);
    return res.status(500).json({ error: "Failed to sign in with Google." });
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
        avatar: user.avatar || "",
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
      avatar: req.user.avatar || "",
    },
  });
};

export default {
  register,
  login,
  googleAuth,
  refresh,
  logout,
  getMe,
};

