import jwt from "jsonwebtoken";

const getAccessSecret = () => process.env.JWT_SECRET || "default_codemesh_access_secret_key";
const getRefreshSecret = () => process.env.JWT_REFRESH_SECRET || "default_codemesh_refresh_secret_key";

/**
 * Signs a short-lived access token (15 minutes)
 * @param {object} payload
 * @returns {string}
 */
export const signAccessToken = (payload) => {
  return jwt.sign(payload, getAccessSecret(), { expiresIn: "15m" });
};

/**
 * Signs a long-lived refresh token (7 days)
 * @param {object} payload
 * @returns {string}
 */
export const signRefreshToken = (payload) => {
  return jwt.sign(payload, getRefreshSecret(), { expiresIn: "7d" });
};

/**
 * Signs a guest token (24 hours) for accessing a specific room
 * @param {{ roomId: string, displayName: string }} param0
 * @returns {string}
 */
export const signGuestToken = ({ roomId, displayName }) => {
  return jwt.sign(
    {
      roomId,
      displayName,
      role: "guest",
    },
    getAccessSecret(),
    { expiresIn: "24h" }
  );
};

/**
 * Verifies an access token
 * @param {string} token
 * @returns {object}
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret());
};

/**
 * Verifies a refresh token
 * @param {string} token
 * @returns {object}
 */
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, getRefreshSecret());
};

export default {
  signAccessToken,
  signRefreshToken,
  signGuestToken,
  verifyAccessToken,
  verifyRefreshToken,
};

