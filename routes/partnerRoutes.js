const express = require("express");
const router = express.Router();
const {
  updatePartner,
  createPartnerCard,
  getAllPartner,
  updatePartnerCard,
  deletePartnerCard,
} = require("../controllers/PartnerController");
const { authenticate } = require("../middlewares/middleware");

// Update main Partner section
router.put("/update", authenticate, updatePartner);

// Create new PartnerCard
router.post("/add", authenticate, createPartnerCard);

// Update PartnerCard
router.put("/update/:id", authenticate, updatePartnerCard);

// Delete PartnerCard
router.delete("/delete/:id", authenticate, deletePartnerCard);

// Get all Partner content (main + cards)
router.get("/", authenticate, getAllPartner);

module.exports = router;
