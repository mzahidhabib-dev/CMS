const HomeImages = require("../models/HomeImages");
const HomeCMS = require("../models/HomeCms");
const sequelize = require("../config/db"); 
const path = require("path");
const multer = require("multer");
const fs = require("fs").promises;
const { successResponse, errorResponse } = require("../utils/response");


const ALLOWED_FIELDS = ["title", "description", "appStoreLink", "googlePlayLink"];

/* =========================
   Update Home CMS Section
   ========================= */
exports.updateHome = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    // Validate unexpected fields
    const receivedFields = Object.keys(req.body);
    const invalidFields = receivedFields.filter(
      (field) => !ALLOWED_FIELDS.includes(field)
    );
    if (invalidFields.length > 0) {
      await transaction.rollback();
      return errorResponse(
        res,
        `Invalid fields in request: ${invalidFields.join(", ")}`,
        400
      );
    }

    // Prepare sanitized update data
    const updateData = {};
    ALLOWED_FIELDS.forEach((field) => {
      if (req.body[field] && typeof req.body[field] === "string") {
        const value = req.body[field].trim();
        if (value !== "") updateData[field] = value;
      }
    });

    if (Object.keys(updateData).length === 0) {
      await transaction.rollback();
      return errorResponse(res, "No valid fields provided to update.", 400);
    }

    // Fetch HomeCMS (singleton with id = 1)
    const existingCMS = await HomeCMS.findOne({ where: { id: 1 }, transaction });
    if (!existingCMS) {
      await transaction.rollback();
      return errorResponse(res, "No HomeCMS record found to update.", 404);
    }

    // Update CMS
    await existingCMS.update(updateData, { transaction });
    await transaction.commit();

    // Fetch updated record
    const updatedCMS = await HomeCMS.findOne({ where: { id: 1 } });

    return successResponse(res, "Home content updated successfully.", updatedCMS);
  } catch (err) {
    await transaction.rollback();
    console.error("[ERROR] Updating Home Content:", err);
    return errorResponse(
      res,
      process.env.NODE_ENV === "production"
        ? "Failed to update home content. Please try again."
        : err.message,
      500
    );
  }
};



const UPLOAD_DIR = path.join(__dirname, "../uploads/home");
const MAX_IMAGES = 12;

// =========================
// Multer Config (disk storage)
// =========================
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
    const filename = uniqueSuffix + path.extname(file.originalname);
    cb(null, filename);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif/;
  const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowed.test(file.mimetype);
  if (extOk && mimeOk) return cb(null, true);
  cb(new Error("Invalid file type. Only JPEG, PNG, and GIF are allowed."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB each
}).array("images", MAX_IMAGES);

// =========================
// Helpers
// =========================

// Convert a stored web path like "/uploads/home/abc.jpg" to an absolute FS path.
const resolveAbsolutePathFromWebPath = (webPath) => {
  const clean = (webPath || "").replace(/^\//, ""); // remove leading slash
  // joins "<projectRoot>/controllers/.." + "uploads/home/abc.jpg"
  return path.join(__dirname, "..", clean);
};

// Best-effort deletion of a single file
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

// Rollback newly uploaded files (Multer has already written them)
const rollbackUploadedFiles = async (files) => {
  if (!files || !files.length) return;
  await Promise.all(
    files.map((f) => deleteFileIfExists(path.join(UPLOAD_DIR, f.filename)))
  );
};

// Build absolute URL from request + a web path
const absoluteUrl = (req, webPath) =>
  `${req.protocol}://${req.get("host")}${webPath}`;

// =========================
// Upload Home Images (instant DB save + limit + rollback)
// =========================
exports.uploadHomeImages = (req, res) => {
  upload(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      console.error("[MULTER ERROR] Uploading Images:", err.message);
      return errorResponse(res, "Image upload failed due to a file processing error.", 400);
    } else if (err) {
      console.error("[ERROR] Uploading Images:", err.message);
      return errorResponse(res, err.message || "Failed to upload images.", 400);
    }

    try {
      if (!req.files || req.files.length === 0) {
        return errorResponse(res, "At least one image must be uploaded.", 400);
      }

      // Enforce global limit
      const existingCount = await HomeImages.count();
      const remaining = MAX_IMAGES - existingCount;

      if (remaining <= 0 || req.files.length > remaining) {
        // We must remove the just-saved files to avoid orphans
        await rollbackUploadedFiles(req.files);
        return errorResponse(
          res,
          `You can only upload ${Math.max(0, remaining)} more image(s).`,
          400
        );
      }

      // Persist to DB
      const saved = await HomeImages.bulkCreate(
        req.files.map((f) => ({
          imageUrl: `/uploads/home/${f.filename}`, // store web path
        }))
      );

      // Build response with absolute URLs
      const data = saved.map((img) => ({
        id: img.id,
        imageUrl: absoluteUrl(req, img.imageUrl),
      }));

      return successResponse(res, "Images uploaded successfully.", data);
    } catch (e) {
      console.error("[ERROR] Handling Uploaded Images:", e);
      // On any failure, roll back the disk writes to prevent orphans
      await rollbackUploadedFiles(req.files);
      return errorResponse(res, "Internal server error while handling uploaded images.", 500);
    }
  });
};

// =========================
// Delete Image (DB + local file)
// =========================
exports.deleteImage = async (req, res) => {
  try {
    const { id } = req.params; // expect /images/:id
    if (!id) return errorResponse(res, "Image ID is required.", 400);

    const image = await HomeImages.findByPk(id);
    if (!image) return errorResponse(res, "Image not found.", 404);

    // Delete local file using stored web path
    const absPath = resolveAbsolutePathFromWebPath(image.imageUrl);
    await deleteFileIfExists(absPath);

    // Delete DB record
    await image.destroy();

    return successResponse(res, "Image deleted successfully.");
  } catch (err) {
    console.error("[ERROR] Deleting Image:", err);
    return errorResponse(res, "Failed to delete image. Please try again.", 500);
  }
};


exports.getHomeContent = async (req, res) => {
  try {
    const homeContent = await HomeCMS.findOne({ where: { id: 1 } });
    const homeImages = await HomeImages.findAll({
      attributes: ["id", "imageUrl", "createdAt", "updatedAt"],
      order: [["id", "ASC"]],
    });

    const data = {
      id: homeContent?.id || null,
      title: homeContent?.title || "",
      description: homeContent?.description || "",
      appStoreLink: homeContent?.appStoreLink || "",
      googlePlayLink: homeContent?.googlePlayLink || "",
      imageUrls: homeImages.map((img) => ({
        id: img.id,
        imageUrl: absoluteUrl(req, img.imageUrl), // ✅ use helper
        createdAt: img.createdAt,
        updatedAt: img.updatedAt,
      })),
    };

    if (!homeContent && homeImages.length === 0) {
      return errorResponse(res, "Home content and images not found.", 404);
    }

    return successResponse(res, "Home content fetched successfully.", data);
  } catch (err) {
    console.error("[ERROR] Fetching Home Content:", err);
    return errorResponse(res, "Failed to fetch home content.", 500);
  }
};
