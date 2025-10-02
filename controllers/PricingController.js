const sequelize = require("../config/db");
const { Op } = require("sequelize");
const PricingFeature = require("../models/pricingFeature");
const Pricing = require("../models/Pricing");
const PricingCard = require("../models/PricingCard");
const { successResponse, errorResponse } = require("../utils/response");

const PricingFeatureController = {
  
  // =====================
  // Update Pricing (id=1)
  // =====================
  async updatePricing(req, res) {
    const transaction = await sequelize.transaction();
    try {
      const { title, description } = req.body;
      const updateData = {};

      if (title && title.trim() !== "") updateData.title = title.trim();
      if (description && description.trim() !== "") updateData.description = description.trim();

      if (Object.keys(updateData).length === 0) {
        await transaction.rollback();
        return errorResponse(res, "No valid fields provided to update.", 400);
      }

      const pricing = await Pricing.findOne({ where: { id: 1 }, transaction });
      if (!pricing) {
        await transaction.rollback();
        return errorResponse(res, "Pricing record not found.", 404);
      }

      await pricing.update(updateData, { transaction });
      await transaction.commit();

      return successResponse(res, "Pricing updated successfully.", pricing);
    } catch (error) {
      await transaction.rollback();
      console.error("[ERROR] Updating Pricing:", error.message);
      return errorResponse(res, "Failed to update Pricing.", 500);
    }
  },

  // =====================
  // Create PricingCard
  // =====================
  async createCard(req, res) {
  try {
    const {
      title,
      price,
      limit,
      description,
      care,
      data,
      support,
      text,
      link,
      features,
    } = req.body;

    // 🔹 Required field validation
    if (!title || !price) {
      return errorResponse(res, "Title and Price are required.", 400);
    }

    // 🔹 Build safe insert object (ignore empty strings)
    const cardData = {
      title: title.trim(),
      price: price.trim(),
      limit: limit && limit.trim() !== "" ? limit.trim() : null,
      description: description && description.trim() !== "" ? description.trim() : null,
      care: care && care.trim() !== "" ? care.trim() : null,
      data: data && data.trim() !== "" ? data.trim() : null,
      support: support && support.trim() !== "" ? support.trim() : null,
      text: text && text.trim() !== "" ? text.trim() : null,
      link: link && link.trim() !== "" ? link.trim() : null,
      features: features ? JSON.parse(features) : [],
    };

    // 🔹 Create record
    const card = await PricingCard.create(cardData);

    return successResponse(res, "PricingCard created successfully.", card);
  } catch (error) {
    console.error("[ERROR] Creating PricingCard:", error.message);
    return errorResponse(res, "Failed to create PricingCard.", 500);
  }
},


  // =====================
  // Get Pricing + Cards + Features
  // =====================

async getCard(req, res) {
    try {
      // 🔹 Fetch Pricing main section
      const pricing = await Pricing.findOne({ where: { id: 1 } });
      if (!pricing) {
        console.warn("[DEBUG] No Pricing record found with id=1");
        return errorResponse(res, "Pricing content not found.", 404);
      }

      // 🔹 Fetch all cards
      const cards = await PricingCard.findAll();
      console.log(`[DEBUG] Found ${cards.length} pricing cards`);

      // 🔹 Attach features to each card
      const cardsWithFeatures = await Promise.all(
        cards.map(async (card) => {
          let featureDetails = [];
          let featureIds = card.features;

          console.log(`[DEBUG] Card ${card.id} raw features:`, featureIds);

          // Normalize JSON column (string or array)
          if (typeof featureIds === "string") {
            try {
              featureIds = JSON.parse(featureIds);
              console.log(
                `[DEBUG] Card ${card.id} parsed features:`,
                featureIds
              );
            } catch (err) {
              console.error(
                `[ERROR] Failed to parse features for card ${card.id}:`,
                err.message
              );
              featureIds = [];
            }
          }

          // Only fetch if valid array
          if (Array.isArray(featureIds) && featureIds.length > 0) {
            featureDetails = await PricingFeature.findAll({
              where: { id: { [Op.in]: featureIds } },
            });
            console.log(
              `[DEBUG] Card ${card.id} fetched ${featureDetails.length} features`
            );
          } else {
            console.log(
              `[DEBUG] Card ${card.id} has no valid feature IDs to fetch`
            );
          }

          return {
            id: card.id,
            title: card.title,
            price: card.price,
            limit: card.limit,
            description: card.description,
            care: card.care,
            data: card.data,
            support: card.support,
            text: card.text,
            link: card.link,
            features: featureDetails,
          };
        })
      );

      return successResponse(res, "Pricing content fetched successfully.", {
        pricing,
        cards: cardsWithFeatures,
      });
    } catch (error) {
      console.error("[ERROR] Fetching Pricing:", error.message);
      return errorResponse(res, "Failed to fetch Pricing.", 500);
    }
  },



  // =====================
  // Update PricingCard
  // =====================
  async updateCard(req, res) {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const card = await PricingCard.findByPk(id);
    if (!card) return errorResponse(res, "Pricing card not found.", 404);

    // Allowed fields only
    const validFields = [
      "title",
      "price",
      "limit",
      "description",
      "care",
      "data",
      "support",
      "text",
      "link",
      "features",
    ];

    const sanitizedData = {};
    for (const key of validFields) {
      if (updateData[key] !== undefined && updateData[key] !== "") {
        sanitizedData[key] =
          key === "features" ? JSON.parse(updateData[key]) : updateData[key].trim();
      }
    }

    if (Object.keys(sanitizedData).length === 0) {
      return errorResponse(res, "No valid fields provided to update.", 400);
    }

    await card.update(sanitizedData);

    return successResponse(res, "PricingCard updated successfully.", card);
  } catch (error) {
    console.error("[ERROR] Updating PricingCard:", error.message);
    return errorResponse(res, "Failed to update PricingCard.", 500);
  }
},

  // =====================
  // Delete PricingCard
  // =====================
  async deleteCard(req, res) {
    try {
      const { id } = req.params;
      const card = await PricingCard.findByPk(id);
      if (!card) return errorResponse(res, "PricingCard not found.", 404);

      await card.destroy();
      return successResponse(res, "PricingCard deleted successfully.");
    } catch (error) {
      console.error("[ERROR] Deleting PricingCard:", error.message);
      return errorResponse(res, "Failed to delete PricingCard.", 500);
    }
  },

  
  
  // ==============================
  // Create Feature
  // ==============================
  async create(req, res) {
    const transaction = await sequelize.transaction();
    try {
      const { feature } = req.body;

      if (!feature || typeof feature !== "string" || feature.trim() === "") {
        return errorResponse(res, "Feature is required and must be a non-empty string.", 400);
      }

      const newFeature = await PricingFeature.create(
        { feature: feature.trim() },
        { transaction }
      );

      await transaction.commit();
      return successResponse(res, "Pricing feature created successfully.", newFeature);
    } catch (error) {
      await transaction.rollback();
      console.error("[ERROR] Creating Pricing Feature:", error.message);
      return errorResponse(res, "Failed to create pricing feature.", 500);
    }
  },

  // ==============================
  // Read All Features
  // ==============================
  async getAll(req, res) {
    try {
      const features = await PricingFeature.findAll({
        order: [["createdAt", "ASC"]],
      });

      return successResponse(res, "Pricing features fetched successfully.", features);
    } catch (error) {
      console.error("[ERROR] Fetching Pricing Features:", error.message);
      return errorResponse(res, "Failed to fetch pricing features.", 500);
    }
  },

  // ==============================
  // Update Feature
  // ==============================
  async update(req, res) {
    const transaction = await sequelize.transaction();
    try {
      const { id } = req.params;
      const { feature } = req.body;

      if (!id) {
        return errorResponse(res, "Feature ID is required.", 400);
      }
      if (!feature) {
        return errorResponse(res, "No feature is provided to update.", 400);
      }

      const record = await PricingFeature.findByPk(id);
      if (!record) {
        return errorResponse(res, "Pricing feature not found.", 404);
      }

      // Only update if non-empty
      if (feature !== undefined && feature.trim() !== "") {
        if (typeof feature !== "string") {
          return errorResponse(res, "Feature must be a string.", 400);
        }
        record.feature = feature.trim();
      }

      await record.save({ transaction });
      await transaction.commit();

      return successResponse(res, "Pricing feature updated successfully.", record);
    } catch (error) {
      await transaction.rollback();
      console.error("[ERROR] Updating Pricing Feature:", error.message);
      return errorResponse(res, "Failed to update pricing feature.", 500);
    }
  },

  // ==============================
  // Delete Feature
  // ==============================
  async delete(req, res) {
    const transaction = await sequelize.transaction();
    try {
      const { id } = req.params;

      if (!id) {
        return errorResponse(res, "Feature ID is required.", 400);
      }

      const record = await PricingFeature.findByPk(id);
      if (!record) {
        return errorResponse(res, "Pricing feature not found.", 404);
      }

      await record.destroy({ transaction });
      await transaction.commit();

      return successResponse(res, "Pricing feature deleted successfully.");
    } catch (error) {
      await transaction.rollback();
      console.error("[ERROR] Deleting Pricing Feature:", error.message);
      return errorResponse(res, "Failed to delete pricing feature.", 500);
    }
  },
};

module.exports = PricingFeatureController;
