// controllers/MobileAppController.js
const path = require("path");
const fs = require("fs").promises;
const multer = require("multer");
const sequelize = require("../config/db");
const MobileAppPage = require("../models/MobileAppPages");
const MobileAppImage = require("../models/MobileAppImages");
const { successResponse, errorResponse } = require("../utils/response");

const MAX_IMAGES = 12;
const UPLOAD_DIR = path.join(__dirname, "../uploads/mobilePages");

/* =========================
   Helpers
   ========================= */
const absoluteUrl = (req, webPath) =>
  `${req.protocol}://${req.get("host")}${webPath}`;

const resolveAbsolutePathFromWebPath = (webPath) =>
  path.join(__dirname, "..", webPath.replace(/^\//, ""));

const deleteFileIfExists = async (absPath) => {
  try {
    await fs.unlink(absPath);
    console.log("[DEBUG] Deleted file:", absPath);
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.error("[ERROR] unlink failed:", absPath, err.message);
    }
  }
};

const rollbackUploadedFiles = async (files) => {
  if (!files || !files.length) return;
  await Promise.all(
    files.map((f) => deleteFileIfExists(path.join(UPLOAD_DIR, f.filename)))
  );
};

/* =========================
   Multer Config
   ========================= */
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
  const allowed = /jpeg|jpg|png|gif/;
  const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowed.test(file.mimetype);
  if (extOk && mimeOk) cb(null, true);
  else cb(new Error("Invalid file type. Only JPEG, PNG, and GIF are allowed."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB per file
}).array("images", MAX_IMAGES);

/* =========================
   Update Mobile Page (text only)
   ========================= */
exports.updateMobilePage = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { title, description } = req.body;
    const ALLOWED_FIELDS = ["title", "description"];

    const receivedFields = Object.keys(req.body);
    const invalidFields = receivedFields.filter(
      (f) => !ALLOWED_FIELDS.includes(f)
    );
    if (invalidFields.length > 0) {
      await transaction.rollback();
      return errorResponse(
        res,
        `Invalid fields: ${invalidFields.join(", ")}`,
        400
      );
    }

    const updateData = {};
    if (title?.trim()) updateData.title = title.trim();
    if (description?.trim()) updateData.description = description.trim();

    if (Object.keys(updateData).length === 0) {
      await transaction.rollback();
      return errorResponse(res, "No valid fields provided to update.", 400);
    }

    const page = await MobileAppPage.findOne({ where: { id: 1 }, transaction });
    if (!page) {
      await transaction.rollback();
      return errorResponse(res, "No MobileAppPage record found.", 404);
    }

    await page.update(updateData, { transaction });
    await transaction.commit();

    return successResponse(res, "Mobile App Page updated successfully.", page);
  } catch (err) {
    await transaction.rollback();
    console.error("[ERROR] Updating MobileAppPage:", err);
    return errorResponse(res, "Failed to update Mobile App Page.", 500);
  }
};


/* =========================
   Upload Mobile App Images
   ========================= */
exports.uploadMobileAppImages = async (req, res) => {
  console.log("[INFO] Upload Mobile App Images: Start");

  upload(req, res, async (err) => {
    if (err) {
      console.error("[ERROR] Multer upload failed:", err.message);
      return errorResponse(res, `Upload failed: ${err.message}`, 400);
    }

    console.log("[DEBUG] Files received:", req.files?.map(f => f.filename));

    if (!req.files || req.files.length === 0) {
      console.warn("[WARN] No files uploaded");
      return errorResponse(res, "No images uploaded.", 400);
    }

    const transaction = await sequelize.transaction();

    try {
      const existingImagesCount = await MobileAppImage.count();
      console.log("[DEBUG] Existing images count:", existingImagesCount);

      const remainingSlots = MAX_IMAGES - existingImagesCount;
      console.log("[DEBUG] Remaining slots available:", remainingSlots);

      if (remainingSlots <= 0) {
        console.warn("[WARN] No remaining slots for upload");
        await rollbackUploadedFiles(req.files);
        return errorResponse(
          res,
          `Maximum limit reached. No more images can be uploaded.`,
          400
        );
      }

      if (req.files.length > remainingSlots) {
        console.warn("[WARN] Too many files uploaded. Rolling back...");
        await rollbackUploadedFiles(req.files);
        return errorResponse(
          res,
          `You can upload only ${remainingSlots} more image(s).`,
          400
        );
      }

      const records = req.files.map((file) => ({
        imageUrl: `/uploads/mobilePages/${file.filename}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      console.log("[DEBUG] Records to insert into DB:", records);

      const savedImages = await MobileAppImage.bulkCreate(records, { transaction });
      await transaction.commit();

      console.log("[INFO] Images saved successfully:", savedImages.map(i => i.id));

      return successResponse(
        res,
        "Images uploaded successfully.",
        savedImages.map((img) => ({
          id: img.id,
          imageUrl: absoluteUrl(req, img.imageUrl),
          createdAt: img.createdAt,
          updatedAt: img.updatedAt,
        }))
      );
    } catch (error) {
      console.error("[ERROR] Upload failed, rolling back:", error);
      await transaction.rollback();
      await rollbackUploadedFiles(req.files);
      return errorResponse(res, "Failed to upload images.", 500);
    }
  });
};


/* =========================
   Delete Image (DB + local file)
   ========================= */

exports.deleteMobileAppImage = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return errorResponse(res, "Image ID is required.", 400);

    const image = await MobileAppImage.findByPk(id);
    if (!image) return errorResponse(res, "Image not found.", 404);

    await deleteFileIfExists(resolveAbsolutePathFromWebPath(image.imageUrl));
    await image.destroy();

    return successResponse(res, "Image deleted successfully.");
  } catch (err) {
    console.error("[ERROR] Deleting MobileAppImage:", err);
    return errorResponse(res, "Failed to delete image.", 500);
  }
};

/* =========================
   Get Mobile App Page Content
   ========================= */
exports.getMobileAppContent = async (req, res) => {
  try {
    const page = await MobileAppPage.findOne({ where: { id: 1 } });
    const images = await MobileAppImage.findAll({
      attributes: ["id", "imageUrl", "createdAt", "updatedAt"],
      order: [["id", "ASC"]],
    });

    if (!page && images.length === 0) {
      return errorResponse(res, "Mobile App Page and images not found.", 404);
    }

    const data = {
      id: page?.id || null,
      title: page?.title || "",
      description: page?.description || "",
      imageUrls: images.map((img) => ({
        id: img.id,
        imageUrl: absoluteUrl(req, img.imageUrl),
        createdAt: img.createdAt,
        updatedAt: img.updatedAt,
      })),
    };

    return successResponse(res, "Mobile App content fetched successfully.", data);
  } catch (err) {
    console.error("[ERROR] Fetching MobileAppContent:", err);
    return errorResponse(res, "Failed to fetch Mobile App content.", 500);
  }
};
