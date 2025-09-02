// routes/authRoutes.js
const express = require("express");
const multer = require("multer");
const {
  login,
  logout,
  forgotPassword,
  verifyOtp,
  resetPassword,
} = require("../controllers/AuthController");
const { authenticate, blacklistToken } = require("../middlewares/middleware");

// Multer (for parsing form-data)
const upload = multer();

const router = express.Router();

/* =====================
        AUTH ROUTES
   ===================== */

// ✅ Login
router.post("/login", upload.none(), login);

// ✅ Logout (Requires Auth)
router.post("/logout", authenticate, upload.none(), logout);

// ✅ Forgot Password (send OTP/email)
router.post("/forgot-password", upload.none(), forgotPassword);

// ✅ Verify OTP
router.post("/verify-otp", upload.none(), verifyOtp);

// ✅ Reset Password (Requires Auth)
router.post("/reset-password", authenticate,  resetPassword);

module.exports = router;
