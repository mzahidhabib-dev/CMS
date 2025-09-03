// routes/menuRoutes.js
const express = require("express");
const multer = require("multer");
const {
  uploadMenuImage,
  updateMenu,
  toggleButtonVisibility,
  getMenuData,
} = require("../controllers/MenuController");
const { authenticate } = require("../middlewares/middleware");

// Multer (for parsing form-data)
const upload = multer();

const router = express.Router();

/* =====================
        MENU ROUTES
   ===================== */

// ✅ Upload Top Image
router.post("/top-img", authenticate, uploadMenuImage);

// ✅ Update Menu (text, titles, etc.)
router.put("/top-bar", authenticate, upload.none(), updateMenu);

// ✅ Toggle Button Visibility
router.put("/button-visibility", authenticate, upload.none(), toggleButtonVisibility);

// ✅ Get Menu Data
router.get("/", authenticate, getMenuData);

module.exports = router;
