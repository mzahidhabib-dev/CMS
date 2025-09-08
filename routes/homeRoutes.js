// routes/homeRoutes.js
const express = require("express");
const multer = require("multer");
const {
  updateHome,
  uploadHomeImages,
  deleteImage,
  getHomeContent,
} = require("../controllers/HomeController");
const { authenticate } = require("../middlewares/middleware");

// Multer (for parsing form-data where needed)
const upload = multer();

const router = express.Router();

/* =====================
        HOME ROUTES
   ===================== */

// ✅ Update Home CMS Content (Requires Auth)
router.put("/update", authenticate,  updateHome);

// ✅ Upload Home Images (Requires Auth, handles files)
router.post("/images", authenticate, uploadHomeImages);

// ✅ Get Home Content (Requires Auth)
router.get("/", authenticate, getHomeContent);

// ✅ Delete Home Image by ID (Requires Auth)
router.delete("/image/:id", authenticate, deleteImage);

module.exports = router;
