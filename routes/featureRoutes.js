const express = require("express");
const router = express.Router();
const {
  updateFeature,
  uploadFeatureIcon,
  createFeatureCard,
  getAllFeatureCards,
  updateFeatureCard,
  deleteFeatureCard,
} = require("../controllers/FeaturesController");
const { authenticate } = require("../middlewares/middleware");
const multer = require("multer");

// Multer instance for parsing form-data without files
const upload = multer();

// =======================
// 🔹 Feature Routes
// =======================

// Update main Feature (heading, detail)
router.put("/feature", authenticate, updateFeature);

// Upload FeatureCard icon
// router.post("/feature/icon",  upload.none(),authenticate, uploadFeatureIcon);

// Create new FeatureCard
router.post("/add", authenticate,  createFeatureCard);

// Update FeatureCard
router.put("/update-card/:id", authenticate,  updateFeatureCard);

// Delete FeatureCard
router.delete("/delete/:id", authenticate, deleteFeatureCard);

// Get all Feature content (main + cards)
router.get("/", authenticate, getAllFeatureCards);

module.exports = router;
