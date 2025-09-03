// middlewares/middleware.js
const jwt = require("jsonwebtoken");
const redisClient = require("../config/redis");

/**
 * Middleware to authenticate user and validate JWT
 */
const authenticate = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  // console.log("[DEBUG] Incoming Authorization Header:", authHeader);

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authorization header missing or malformed.",
    });
  }

  const token = authHeader.split(" ")[1];
  // console.log("[DEBUG] Extracted Token:", token);

  try {
    // Check if the token is blacklisted in Redis
    const isBlacklisted = await redisClient.get(`blacklist:${token}`);
    if (isBlacklisted) {
      return res.status(401).json({
        success: false,
        message: "Token is invalid or blacklisted.",
      });
    }

    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach the decoded user payload & token to the request
    req.user = decoded;
    req.token = token; // ✅ now available for logout

    next(); // Allow the request to proceed
  } catch (error) {
    console.error("JWT Authentication Error:", error.message);

    const errorMessage =
      error.name === "TokenExpiredError"
        ? "Token has expired."
        : "Invalid or malformed token.";

    return res.status(401).json({
      success: false,
      message: errorMessage,
    });
  }
};

/**
 * Utility to blacklist a token (e.g., during logout)
 */
const blacklistToken = async (token) => {
  try {
    const decoded = jwt.decode(token);
    if (!decoded || !decoded.exp) {
      console.error("Failed to decode token for blacklisting.");
      return;
    }

    // Get remaining lifetime of the token
    const expiry = decoded.exp - Math.floor(Date.now() / 1000);

    if (expiry > 0) {
      // Store in Redis with expiry (auto-removes after token naturally expires)
      await redisClient.setEx(`blacklist:${token}`, expiry, "true");
      // console.log(`[DEBUG] Token blacklisted for ${expiry} seconds`);
    }
  } catch (err) {
    console.error("Failed to blacklist token:", err);
  }
};

module.exports = { authenticate, blacklistToken };
