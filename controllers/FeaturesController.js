const sequelize = require("../config/db");
const path = require("path");
const multer = require("multer");
const fs = require("fs").promises;
const Feature = require("../models/Features");
const FeatureCard = require("../models/FeatureCards");
const { successResponse, errorResponse } = require("../utils/response");

// =====================================
// Config
// =====================================
const UPLOAD_DIR = path.join(__dirname, "../uploads/features");
const MAX_ICON_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = /jpeg|jpg|png|gif|svg/;

// =====================================
// Multer Setup
// =====================================
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      cb(null, UPLOAD_DIR);
    } catch (err) {
      console.error("[ERROR] Failed to ensure upload dir:", err.message);
      cb(err, null);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const extOk = ALLOWED_TYPES.test(
    path.extname(file.originalname).toLowerCase()
  );
  const mimeOk = ALLOWED_TYPES.test(file.mimetype);
  if (extOk && mimeOk) return cb(null, true);
  cb(new Error("Invalid file type. Only JPEG, PNG, GIF, and SVG are allowed."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_ICON_SIZE },
}).single("icon");

// Async wrapper for multer
const handleUpload = (req, res) =>
  new Promise((resolve, reject) => {
    upload(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

// =====================================
// Helpers
// =====================================
const absoluteUrl = (req, webPath) =>
  webPath ? `${req.protocol}://${req.get("host")}${webPath}` : null;

const deleteFileIfExists = async (absPath) => {
  try {
    await fs.unlink(absPath);
    console.log("[DEBUG] Deleted file:", absPath);
  } catch (err) {
    if (err.code === "ENOENT") {
      console.log("[DEBUG] File not found (skip):", absPath);
    } else {
      console.error("[ERROR] unlink failed:", absPath, err.message);
    }
  }
};

// =====================================
// Update Feature (heading, detail)
// =====================================
exports.updateFeature = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { heading, detail } = req.body;

    if (!heading && !detail) {
      return errorResponse(
        res,
        "At least one of 'heading' or 'detail' is required.",
        400
      );
    }

    // Validation
    const errors = {};
    if (
      heading !== undefined &&
      (typeof heading !== "string" || heading.trim() === "")
    ) {
      errors.heading = "Heading must be a non-empty string.";
    }
    if (
      detail !== undefined &&
      (typeof detail !== "string" || detail.trim() === "")
    ) {
      errors.detail = "Detail must be a non-empty string.";
    }
    if (Object.keys(errors).length > 0) {
      return errorResponse(res, errors, 400);
    }

    // Prepare fields
    const updatedFields = {};
    if (heading !== undefined) updatedFields.heading = heading.trim();
    if (detail !== undefined) updatedFields.detail = detail.trim();

    // Fetch record (assuming only one row exists with id = 1)
    const existingFeature = await Feature.findOne({ where: { id: 1 } });
    if (!existingFeature) {
      await transaction.rollback();
      return errorResponse(
        res,
        "No existing Feature record found to update.",
        404
      );
    }

    await existingFeature.update(updatedFields, { transaction });
    await transaction.commit();

    return successResponse(
      res,
      "Feature updated successfully.",
      existingFeature
    );
  } catch (error) {
    await transaction.rollback();
    console.error("[ERROR] Updating Feature:", error);
    return errorResponse(res, "Failed to update Feature. Please try again.", 500);
  }
};

// =====================================
// Create FeatureCard (upload + save DB)
// =====================================
exports.createFeatureCard = async (req, res) => {
  try {
    await handleUpload(req, res);

    const transaction = await sequelize.transaction();
    try {
      if (!req.file) {
        return errorResponse(res, "Icon is required.", 400);
      }

      const { title, description } = req.body;
      const errors = {};
      if (!title || title.trim() === "")
        errors.title = "Title is required and must be a non-empty string.";
      if (!description || description.trim() === "")
        errors.description =
          "Description is required and must be a non-empty string.";
      if (Object.keys(errors).length > 0) {
        await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
        return errorResponse(res, errors, 400);
      }

      const webPath = `/uploads/features/${req.file.filename}`;
      const newCard = await FeatureCard.create(
        { icon: webPath, title: title.trim(), description: description.trim() },
        { transaction }
      );

      await transaction.commit();

      return successResponse(res, "FeatureCard created successfully.", {
        id: newCard.id,
        title: newCard.title,
        description: newCard.description,
        icon: absoluteUrl(req, newCard.icon),
      });
    } catch (error) {
      await transaction.rollback();
      console.error("[ERROR] Creating FeatureCard:", error.message);
      if (req.file) {
        await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
      }
      return errorResponse(res, "Failed to create FeatureCard.", 500);
    }
  } catch (err) {
    console.error("[ERROR] Uploading Icon:", err.message);
    return errorResponse(
      res,
      err.message || "Icon upload failed due to a file error.",
      400
    );
  }
};

// =====================================
// Get Feature + FeatureCards
// =====================================
exports.getAllFeatureCards = async (req, res) => {
  try {
    const feature = await Feature.findOne();
    if (!feature) return errorResponse(res, "Feature content not found.", 404);

    const featureCards = await FeatureCard.findAll();
    const data = {
      feature: {
        id: feature.id,
        heading: feature.heading,
        detail: feature.detail,
      },
      featureCards: featureCards.map((card) => ({
        id: card.id,
        title: card.title,
        description: card.description,
        icon: absoluteUrl(req, card.icon),
      })),
    };

    console.log(`[DEBUG] Fetched ${featureCards.length} feature cards.`);
    return successResponse(res, "Feature content fetched successfully.", data);
  } catch (error) {
    console.error("[ERROR] Fetching Feature and FeatureCards:", error.message);
    return errorResponse(res, "Failed to fetch Feature and FeatureCards.", 500);
  }
};

// =====================================
// Update FeatureCard (replace icon safely)
// =====================================
exports.updateFeatureCard = async (req, res) => {
  try {
    await handleUpload(req, res);

    const transaction = await sequelize.transaction();
    try {
      const { id } = req.params;
      const { title, description } = req.body;

      if (!id) {
        if (req.file) await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
        return errorResponse(res, "FeatureCard ID is required.", 400);
      }

      const featureCard = await FeatureCard.findByPk(id);
      if (!featureCard) {
        if (req.file) await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
        return errorResponse(res, "FeatureCard not found.", 404);
      }

      let updatedFields = {};
      if (title && title.trim() !== "") updatedFields.title = title.trim();
      if (description && description.trim() !== "")
        updatedFields.description = description.trim();

      let oldIconPath;
      if (req.file) {
        const newWebPath = `/uploads/features/${req.file.filename}`;
        oldIconPath = featureCard.icon
          ? path.join(__dirname, "..", featureCard.icon)
          : null;
        updatedFields.icon = newWebPath;
      }

      await featureCard.update(updatedFields, { transaction });
      await transaction.commit();

      if (req.file && oldIconPath) {
        await deleteFileIfExists(oldIconPath);
        console.log("[DEBUG] Old icon deleted:", oldIconPath);
      }

      return successResponse(res, "FeatureCard updated successfully.", {
        id: featureCard.id,
        title: featureCard.title,
        description: featureCard.description,
        icon: absoluteUrl(req, featureCard.icon),
      });
    } catch (error) {
      await transaction.rollback();
      console.error("[ERROR] Updating FeatureCard:", error.message);
      if (req.file) {
        await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
        console.log("[DEBUG] Rolled back new icon:", req.file.filename);
      }
      return errorResponse(res, "Failed to update FeatureCard.", 500);
    }
  } catch (err) {
    console.error("[ERROR] Uploading Icon:", err.message);
    return errorResponse(res, "Icon upload failed.", 400);
  }
};

// =====================================
// Delete FeatureCard (remove DB + file)
// =====================================
exports.deleteFeatureCard = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return errorResponse(res, "FeatureCard ID is required.", 400);

    const featureCard = await FeatureCard.findByPk(id);
    if (!featureCard) return errorResponse(res, "FeatureCard not found.", 404);

    const iconPath = featureCard.icon;
    await featureCard.destroy();

    if (iconPath) {
      const absPath = path.join(__dirname, "..", iconPath);
      await deleteFileIfExists(absPath);
    } else {
      console.log("[DEBUG] No icon path stored in DB for this FeatureCard.");
    }

    return successResponse(res, "FeatureCard deleted successfully.");
  } catch (error) {
    console.error("[ERROR] Deleting FeatureCard:", error.message);
    return errorResponse(res, "Failed to delete FeatureCard.", 500);
  }
};
