// utils/jwt.js
const jwt = require("jsonwebtoken");
const appConfig = require("../config/appConfig");

/**
 * Generate a JWT token
 * @param {Object} payload - Data to encode in the token (e.g., { id, email })
 * @param {string} [expiresIn=appConfig.JWT_EXPIRY] - Token expiry duration
 * @returns {string} JWT token
 */
const generateToken = (payload, expiresIn = appConfig.JWT_EXPIRY) => {
  return jwt.sign(payload, appConfig.JWT_SECRET, { expiresIn });
};

module.exports = { generateToken };
