const express = require("express");
const router = express.Router();
const {
  updateFooter,
  addSocialLink,
  updateSocialLink,
  deleteSocialLink,
  getFooterContent,
} = require("../controllers/FooterController");
const { authenticate } = require("../middlewares/middleware");
const multer = require("multer");

// Multer instance for parsing form-data without files
const upload = multer();

// =======================
// 🔹 Footer Routes
// =======================

// Update main Footer (email, phoneCode, phoneNumber)
router.put("/update", authenticate, upload.none(), updateFooter);

// Create new Social Link (upload + save)
router.post("/add", authenticate, addSocialLink);

// Update Social Link
router.put("/update-link/:id", authenticate, updateSocialLink);

// Delete Social Link
router.delete("/delete/:id", authenticate, deleteSocialLink);

// Get all Footer content
router.get("/", authenticate, getFooterContent);

module.exports = router;
