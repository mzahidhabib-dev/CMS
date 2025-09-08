// routes/mobilePages.js
const express = require("express");
const multer = require("multer");
const {
  updateMobilePage,
  uploadMobileAppImages,
  deleteMobileAppImage,
  getMobileAppContent,
} = require("../controllers/MobilePagesController");
const { authenticate } = require("../middlewares/middleware");

// Multer (for parsing form-data)
const upload = multer();

const router = express.Router();

/* =====================
     MOBILE PAGES ROUTES
   ===================== */

// ✅ Update Mobile Page (titles, descriptions etc.)
router.put("/update", authenticate, upload.none(), updateMobilePage);

// ✅ Upload Mobile App Images
router.post("/images", authenticate, uploadMobileAppImages);

// ✅ Delete Mobile App Image
router.delete("/delete/:id", authenticate, deleteMobileAppImage);

// ✅ Get Mobile App Content
router.get("/", authenticate, getMobileAppContent);

module.exports = router;
