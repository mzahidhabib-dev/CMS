// routes/faqsRoutes.js
const express = require("express");
const multer = require("multer");
const {
  updateFAQsSection,
  createFAQ,
  getFAQsContent,
  updateFAQ,
  deleteFAQ,
} = require("../controllers/FAQsController");
const { authenticate } = require("../middlewares/middleware");

// Multer (for parsing form-data)
const upload = multer();

const router = express.Router();

/* =====================
        FAQ ROUTES
   ===================== */

// ✅ Update FAQs Section (Requires Auth)
router.put("/update-section", authenticate, upload.none(), updateFAQsSection);

// ✅ Add New FAQ (Requires Auth)
router.post("/add", authenticate, upload.none(), createFAQ);

// ✅ Update Existing FAQ (Requires Auth)
router.put("/update", authenticate, upload.none(), updateFAQ);

// ✅ Delete FAQ (Requires Auth)
router.delete("/delete", authenticate, deleteFAQ);

// ✅ Get FAQs Content (Requires Auth)
router.get("/", authenticate, getFAQsContent);

module.exports = router;
