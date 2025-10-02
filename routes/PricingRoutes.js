const express = require("express");
const router = express.Router();
const PricingController = require("../controllers/PricingController");
const { authenticate } = require("../middlewares/middleware");

// =======================
// 🔹 Pricing Feature Routes
// =======================
router.post("/", authenticate, PricingController.create);
router.get("/", authenticate, PricingController.getAll);
router.put("/:id", authenticate, PricingController.update);
router.delete("/:id", authenticate, PricingController.delete);

// Update title and description of Pricing section
router.put("/", authenticate, PricingController.updatePricing);

// Create PricingCard
router.post("/card", authenticate, PricingController.createCard);

// Update PricingCard
router.put("/card/:id", authenticate, PricingController.updateCard);

// Delete PricingCard
router.delete("/card/:id", authenticate, PricingController.deleteCard);

// Get Pricing + Cards + Features
router.get("/pricing", authenticate, PricingController.getCard);

module.exports = router;
