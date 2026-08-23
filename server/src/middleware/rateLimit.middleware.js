import rateLimit from "express-rate-limit";

/**
 * Rate limiter for auth endpoints: max 10 requests per 15 minutes per IP
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    error: "Too many authentication attempts from this IP. Please try again after 15 minutes.",
  },
});

export default {
  authLimiter,
};

