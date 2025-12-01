const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");
const axios = require("axios");
const appConfig = require("../config/appConfig");
const { successResponse, errorResponse } = require("../utils/response");
const { generateOtp } = require("../utils/otp");
const { generateToken } = require("../utils/jwt");
const redisClient = require("../config/redis");
const sequelize = require("../config/db");

// =========================
// Login
// =========================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return errorResponse(res, "Email and password are required", 400);
    }

    const user = await Admin.findOne({ where: { email } });
    if (!user) {
      return errorResponse(res, "Admin not found", 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return errorResponse(res, "Invalid email or password", 401);
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return successResponse(res, "Login successful!", {
      id: user.id,
      email: user.email,
      name: user.name,
      token,
    });
  } catch (error) {
    console.error("[ERROR] Login Failed:", error);
    return errorResponse(res, "Something went wrong during login", 500);
  }
};

// =========================
// Logout
// =========================

exports.logout = async (req, res) => {
  try {
    const token = req.token; // set from middleware
    // console.log("Logout token:", token);

    if (!token) {
      return errorResponse(res, "Token not found", 400);
    }

    const decoded = jwt.decode(token);
    if (!decoded || !decoded.exp) {
      return errorResponse(res, "Invalid token", 400);
    }

    const ttl = decoded.exp - Math.floor(Date.now() / 1000);

    if (ttl > 0) {
      await redisClient.setEx(`blacklist:${token}`, ttl, "true"); // ✅ match middleware
      // console.log(`[DEBUG] Token stored in Redis as blacklist:${token} for ${ttl}s`);
    }

    return successResponse(res, "Logout successful!");
  } catch (error) {
    console.error("[ERROR] Logout Failed:", error);
    return errorResponse(res, "Something went wrong during logout", 500);
  }
};



// =========================
// Forgot Password
// =========================
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return errorResponse(res, "Email is required", 400);

    const admin = await Admin.findOne({ where: { email } });
    if (!admin) return errorResponse(res, "Email not registered", 404);

    // 1) Generate OTP (length from config)
    const otp = generateOtp(appConfig.OTP_LENGTH); // e.g. '7043'
console.log("[DEBUG] OTP generated for", email, ":", otp);

    // 2) Hash OTP before storing (IMPORTANT)
    const hashedOtp = await bcrypt.hash(String(otp), appConfig.SALT_ROUNDS);
console.log("[DEBUG] Hashed OTP stored:", hashedOtp);

    // 3) Save hashed OTP + expiry (10 minutes) in DB
    admin.otp = hashedOtp; // NOTE: model column must be STRING to store hashed value
    admin.otpExpiry = new Date(Date.now() + appConfig.OTP_EXPIRY_MS);
    await admin.save();

    // 4) Send OTP via email API (projectName = "Famocare")
    const emailPayload = {
      title: "Forgot password OTP",
      email: admin.email,
      projectName: "Famocare",
      description: `Your OTP is ${otp}. It will expire in ${appConfig.OTP_EXPIRY_MS / 60000} minutes.`,
      // include otp separately only if your email API expects it (safe to include in POST payload)
      otp: Number(otp),
    };
console.log("Email Payload:", emailPayload);
    // call external email service
    const response = await axios.post(appConfig.EMAIL_API, emailPayload);

    if (response && response.status >= 200 && response.status < 300) {
      return successResponse(res, "OTP sent successfully to your email.");
    }

    // non-2xx from email API
    console.error("[ERROR] Forgot Password - Email API non-2xx:", response?.status, response?.data);
    return errorResponse(res, "Failed to send OTP email", 500);
  } catch (err) {
    // If axios error includes response, log details for debugging (do NOT return raw details to client)
    if (err?.response) {
      console.error("[ERROR] Forgot Password - Email API Error:", {
        status: err.response.status,
        data: err.response.data,
      });
    } else {
      console.error("[ERROR] Forgot Password:", err);
    }
    return errorResponse(res, "Error generating OTP", 500);
  }
};


// =========================
// Verify OTP
// =========================


exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    console.log("[DEBUG] Verify OTP request:", { email, otp });

    const user = await Admin.findOne({ where: { email } });
    if (!user) {
      console.log("[DEBUG] User not found for email:", email);
      return errorResponse(res, "User not found", 404);
    }

    console.log("[DEBUG] Stored hashed OTP:", user.otp);
    console.log("[DEBUG] OTP expiry:", user.otpExpiry);

    if (!user.otp || new Date() > user.otpExpiry) {
      console.log("[DEBUG] OTP missing or expired");
      return errorResponse(res, "OTP expired", 400);
    }

    const isValidOtp = await bcrypt.compare(String(otp), user.otp);
    console.log("[DEBUG] bcrypt compare result:", isValidOtp);

    if (!isValidOtp) return errorResponse(res, "Invalid OTP", 400);

    const token = generateToken({ id: user.id, email: user.email }, "15m");

    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    return successResponse(res, "OTP verified successfully!", { token });
  } catch (error) {
    console.error("[ERROR] Verify OTP Failed:", error);
    return errorResponse(res, "Something went wrong", 500);
  }
};


// =========================
// Reset Password
// =========================
exports.resetPassword = async (req, res) => {
  try {
    const { newPassword, confirmPassword } = req.body;
    if (!newPassword || !confirmPassword)
      return errorResponse(res, "Password and confirmPassword are required", 400);

    if (newPassword !== confirmPassword)
      return errorResponse(res, "New Passwords and Confirm Password do not match", 400);

    // JWT middleware should set req.user after verification
    const user = await Admin.findByPk(req.user.id);
    if (!user) return errorResponse(res, "User not found", 404);

    user.password = await bcrypt.hash(newPassword, appConfig.SALT_ROUNDS);
    await user.save();

    return successResponse(res, "Password reset successful!");
  } catch (error) {
    console.error("[ERROR] Reset Password Failed:", error);
    return errorResponse(res, "Something went wrong", 500);
  }
};

