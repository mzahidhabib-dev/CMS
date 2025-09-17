const sequelize = require("../config/db");
const path = require("path");
const multer = require("multer");
const fs = require("fs").promises;
const Partner = require("../models/partner");
const PartnerCard = require("../models/PartnerCard.js");
const { successResponse, errorResponse } = require("../utils/response");

// =====================
// Config
// =====================
const UPLOAD_DIR = path.join(__dirname, "../uploads/partner");
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = /jpeg|jpg|png|gif|svg/;

// Multer Setup
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      cb(null, UPLOAD_DIR);
    } catch (err) {
      console.error("[ERROR] Creating upload dir:", err.message);
      cb(err, null);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const extOk = ALLOWED_TYPES.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = ALLOWED_TYPES.test(file.mimetype);
  if (extOk && mimeOk) cb(null, true);
  else cb(new Error("Invalid file type. Allowed: JPEG, PNG, GIF, SVG."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
}).single("image");

const handleUpload = (req, res) =>
  new Promise((resolve, reject) => {
    upload(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

const absoluteUrl = (req, webPath) =>
  webPath ? `${req.protocol}://${req.get("host")}${webPath}` : null;

const deleteFileIfExists = async (absPath) => {
  try {
    await fs.unlink(absPath);
    console.log("[DEBUG] Deleted file:", absPath);
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.error("[ERROR] Failed unlink:", absPath, err.message);
    }
  }
};

// =====================
// Update Partner Section
// =====================
exports.updatePartner = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { title, description, buttonTitle, refLink } = req.body;
    const updateData = {};
    const errors = {};

    // Allowed fields only
    const allowedFields = ["title", "description", "buttonTitle", "refLink"];
    const invalidFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      await transaction.rollback();
      return errorResponse(
        res,
        `Invalid fields provided: ${invalidFields.join(", ")}`,
        400
      );
    }

    // Title
    if (title !== undefined && title.trim() !== "") {
      if (typeof title !== "string") {
        errors.title = "Title must be a string.";
      } else {
        updateData.title = title.trim();
      }
    }

    // Description
    if (description !== undefined && description.trim() !== "") {
      if (typeof description !== "string") {
        errors.description = "Description must be a string.";
      } else {
        updateData.description = description.trim();
      }
    }

    // Button Title
    if (buttonTitle !== undefined && buttonTitle.trim() !== "") {
      if (typeof buttonTitle !== "string") {
        errors.buttonTitle = "Button title must be a string.";
      } else {
        updateData.buttonTitle = buttonTitle.trim();
      }
    }

    // Ref Link
    if (refLink !== undefined && refLink.trim() !== "") {
      if (typeof refLink !== "string") {
        errors.refLink = "Reference link must be a string.";
      } else {
        updateData.refLink = refLink.trim();
      }
    }

    if (Object.keys(errors).length > 0) {
      await transaction.rollback();
      return errorResponse(res, errors, 400);
    }

    if (Object.keys(updateData).length === 0) {
      await transaction.rollback();
      return errorResponse(res, "No valid fields provided to update.", 400);
    }

    const partner = await Partner.findOne({ where: { id: 1 }, transaction });
    if (!partner) {
      await transaction.rollback();
      return errorResponse(res, "Partner record not found.", 404);
    }

    await partner.update(updateData, { transaction });
    await transaction.commit();

    return successResponse(res, "Partner updated successfully.", partner);
  } catch (error) {
    await transaction.rollback();
    console.error("[ERROR] Updating Partner:", error.message);
    return errorResponse(res, "Failed to update Partner. Please try again.", 500);
  }
};

// =====================
// Create PartnerCard
// =====================
exports.createPartnerCard = async (req, res) => {
  try {
    await handleUpload(req, res);

    if (!req.file) return errorResponse(res, "Image is required.", 400);

    const { description } = req.body;
    if (!description || description.trim() === "") {
      await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
      return errorResponse(res, "Description is required.", 400);
    }

    const webPath = `/uploads/partner/${req.file.filename}`;
    const newCard = await PartnerCard.create({
      image: webPath,
      description: description.trim(),
    });

    return successResponse(res, "PartnerCard created successfully.", {
      id: newCard.id,
      description: newCard.description,
      image: absoluteUrl(req, newCard.image),
    });
  } catch (err) {
    console.error("[ERROR] Creating PartnerCard:", err.message);
    return errorResponse(res, err.message || "Failed to create PartnerCard.", 500);
  }
};

// =====================
// Get Partner + PartnerCards
// =====================
exports.getAllPartner = async (req, res) => {
  try {
    const partner = await Partner.findOne();
    const partnerCards = await PartnerCard.findAll();

    if (!partner) return errorResponse(res, "Partner content not found.", 404);

    const data = {
      partner: {
        id: partner.id,
        title: partner.title,
        description: partner.description,
        buttonTitle: partner.buttonTitle,
        refLink: partner.refLink,
      },
      cards: partnerCards.map((card) => ({
        id: card.id,
        description: card.description,
        image: absoluteUrl(req, card.image),
      })),
    };

    return successResponse(res, "Partner content fetched successfully.", data);
  } catch (error) {
    console.error("[ERROR] Fetching Partner:", error.message);
    return errorResponse(res, "Failed to fetch Partner content.", 500);
  }
};

// =====================
// Update PartnerCard
// =====================
exports.updatePartnerCard = async (req, res) => {
  try {
    await handleUpload(req, res);

    const { id } = req.params;
    const { description } = req.body;

    const card = await PartnerCard.findByPk(id);
    if (!card) {
      if (req.file) await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
      return errorResponse(res, "PartnerCard not found.", 404);
    }

    let updateData = {};
    if (description && description.trim() !== "")
      updateData.description = description.trim();

    let oldImagePath;
    if (req.file) {
      const newWebPath = `/uploads/partner/${req.file.filename}`;
      oldImagePath = card.image ? path.join(__dirname, "..", card.image) : null;
      updateData.image = newWebPath;
    }

    await card.update(updateData);

    if (req.file && oldImagePath) await deleteFileIfExists(oldImagePath);

    return successResponse(res, "PartnerCard updated successfully.", {
      id: card.id,
      description: card.description,
      image: absoluteUrl(req, card.image),
    });
  } catch (error) {
    console.error("[ERROR] Updating PartnerCard:", error.message);
    return errorResponse(res, "Failed to update PartnerCard.", 500);
  }
};

// =====================
// Delete PartnerCard
// =====================
exports.deletePartnerCard = async (req, res) => {
  try {
    const { id } = req.params;
    const card = await PartnerCard.findByPk(id);

    if (!card) return errorResponse(res, "PartnerCard not found.", 404);

    const oldImagePath = card.image ? path.join(__dirname, "..", card.image) : null;
    await card.destroy();

    if (oldImagePath) await deleteFileIfExists(oldImagePath);

    return successResponse(res, "PartnerCard deleted successfully.");
  } catch (error) {
    console.error("[ERROR] Deleting PartnerCard:", error.message);
    return errorResponse(res, "Failed to delete PartnerCard.", 500);
  }
};
