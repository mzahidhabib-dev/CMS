const path = require("path");
const fs = require("fs").promises;
const multer = require("multer");
const sequelize = require("../config/db");
const redisClient = require("../config/redis");
const { successResponse, errorResponse } = require("../utils/response");

const MenuTopBar = require("../models/MenuTopBar");
const MenuBar = require("../models/MenuBar");
const MenuBarText = require("../models/MenuBarText");

// =========================
// Multer Config
// =========================

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      const uploadPath = path.join(__dirname, "../uploads/menu");
      console.log("[DEBUG] Upload path:", uploadPath);

      await fs.mkdir(uploadPath, { recursive: true });
      cb(null, uploadPath);
    } catch (err) {
      console.error("[ERROR] Failed to create upload folder:", err.message);
      cb(err, null);
    }
  },
  filename: (req, file, cb) => {
    console.log("[DEBUG] Incoming file:", {
      fieldname: file.fieldname,
      originalname: file.originalname,
      mimetype: file.mimetype,
    });

    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const filename = uniqueSuffix + path.extname(file.originalname);

    console.log("[DEBUG] Generated filename:", filename);
    cb(null, filename);
  },
});

// =========================
// Multer File Filter
// =========================
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif/;
  const extName = allowedTypes.test(
    path.extname(file.originalname).toLowerCase()
  );
  const mimeType = allowedTypes.test(file.mimetype);

  console.log("[DEBUG] File filter check:", {
    extName,
    mimeType,
    mimetype: file.mimetype,
    ext: path.extname(file.originalname).toLowerCase(),
  });

  if (extName && mimeType) cb(null, true);
  else cb(new Error("Invalid file type. Only JPEG, PNG, and GIF are allowed."));
};

// =========================
// Multer Instance
// =========================
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
}).single("image");

// =========================
// Upload Menu Image Controller
// =========================
exports.uploadMenuImage = (req, res) => {
  console.log("[DEBUG] Upload request headers:", req.headers);
  console.log("[DEBUG] Upload request body before parsing:", req.body);

  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      console.error("[MULTER ERROR] Uploading Image:", err.message);
      return errorResponse(
        res,
        "Image upload failed due to a file processing error.",
        400
      );
    } else if (err) {
      console.error("[ERROR] Uploading Image:", err.message);
      return errorResponse(res, err.message || "Failed to upload image.", 400);
    }

    if (!req.file) {
      console.warn("[DEBUG] No file received in request.");
      return errorResponse(
        res,
        "No file uploaded. Please select an image.",
        400
      );
    }

    console.log("[DEBUG] File successfully uploaded:", req.file);

    const filePath = `/uploads/menu/${req.file.filename}`;
    const baseUrl =
      process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;

    return successResponse(res, "Image uploaded successfully.", {
      imagePath: `${baseUrl}${filePath}`,
    });
  });
};

// =========================
// Allowed Fields
// =========================
const allowedFields = {
  menuTopBar: ["image", "tabName"],
  menuBar: ["menuImage", "companyName", "buttonText", "buttonLink"],
  menuBarText: [
    "home",
    "features",
    "link",
    "pages",
    "videos",
    "pricing",
    "partner",
    "FAQs",
  ],
};

// =========================
// Helpers
// =========================
const validateInput = (input, section) => {
  const receivedFields = Object.keys(input);
  return receivedFields.filter(
    (field) => !allowedFields[section].includes(field)
  );
};

const sanitizeInput = (obj, fields) => {
  const updateData = {};
  for (const field of fields) {
    if (obj[field] && obj[field].trim() !== "") {
      updateData[field] = obj[field].trim();
    }
  }
  return updateData;
};

// Build full image URL dynamically
const getFullImageUrl = (req, path) => {
  if (!path) return "";
  const baseUrl =
    process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;
  return `${baseUrl}/${path}`;
};

// Helper to safely delete file
const deleteFileIfExists = async (filePath) => {
  try {
    if (!filePath) return;

    const absolutePath = path.isAbsolute(filePath)
      ? filePath
      : path.join(__dirname, "..", filePath);

    try {
      await fs.access(absolutePath); // check if file exists
      await fs.unlink(absolutePath); // delete file
      console.log("[DEBUG] Deleted old file:", absolutePath);
    } catch {
      console.log("[DEBUG] Old file not found, skipping:", absolutePath);
    }
  } catch (err) {
    console.error("[ERROR] Failed to delete file:", err.message);
  }
};

// =========================
// Update Menu
// =========================

exports.updateMenu = async (req, res) => {
  try {
    const { menuTopBar, menuBar, menuBarText } = req.body;

    await sequelize.transaction(async (t) => {
      // =========================
      // MenuTopBar
      // =========================
      if (menuTopBar) {
        const invalidFields = validateInput(menuTopBar, "menuTopBar");
        if (invalidFields.length > 0) {
          throw new Error(
            `Invalid fields in menuTopBar: ${invalidFields.join(", ")}`
          );
        }

        const updateData = sanitizeInput(menuTopBar, allowedFields.menuTopBar);
        if (Object.keys(updateData).length > 0) {
          // delete old file if image is being replaced
          if (updateData.image) {
            const old = await MenuTopBar.findOne({ where: { id: 1 } });
            if (old && old.image && old.image !== updateData.image) {
              deleteFileIfExists(old.image);
            }
          }

          console.log("[DEBUG] Updating MenuTopBar:", updateData);
          await MenuTopBar.update(updateData, {
            where: { id: 1 },
            transaction: t,
          });
        }
      }

      // =========================
      // MenuBar
      // =========================
      if (menuBar) {
        const invalidFields = validateInput(menuBar, "menuBar");
        if (invalidFields.length > 0) {
          throw new Error(
            `Invalid fields in menuBar: ${invalidFields.join(", ")}`
          );
        }

        const updateData = sanitizeInput(menuBar, allowedFields.menuBar);
        if (Object.keys(updateData).length > 0) {
          // delete old file if image is being replaced
          if (updateData.menuImage) {
            const old = await MenuBar.findOne({ where: { id: 1 } });
            if (old && old.menuImage && old.menuImage !== updateData.menuImage) {
              deleteFileIfExists(old.menuImage);
            }
          }

          console.log("[DEBUG] Updating MenuBar:", updateData);
          await MenuBar.update(updateData, {
            where: { id: 1 },
            transaction: t,
          });
        }
      }

      // =========================
      // MenuBarText
      // =========================
      if (menuBarText) {
        const invalidFields = validateInput(menuBarText, "menuBarText");
        if (invalidFields.length > 0) {
          throw new Error(
            `Invalid fields in menuBarText: ${invalidFields.join(", ")}`
          );
        }

        const updateData = sanitizeInput(
          menuBarText,
          allowedFields.menuBarText
        );
        if (Object.keys(updateData).length > 0) {
          console.log("[DEBUG] Updating MenuBarText:", updateData);
          await MenuBarText.update(updateData, {
            where: { id: 1 },
            transaction: t,
          });
        }
      }
    });

    // =========================
    // Clear cache after commit
    // =========================
    await redisClient.del("menu:data");

    // Fetch updated data
    const [updatedMenuTopBar, updatedMenuBar, updatedMenuBarText] =
      await Promise.all([
        MenuTopBar.findOne({ where: { id: 1 } }),
        MenuBar.findOne({ where: { id: 1 } }),
        MenuBarText.findOne({ where: { id: 1 } }),
      ]);

    return successResponse(res, "Sections updated successfully.", {
      menuTopBar: updatedMenuTopBar
        ? {
            ...updatedMenuTopBar.toJSON(),
            image: getFullImageUrl(req, updatedMenuTopBar.image),
          }
        : {},
      menuBar: updatedMenuBar
        ? {
            ...updatedMenuBar.toJSON(),
            menuImage: getFullImageUrl(req, updatedMenuBar.menuImage),
          }
        : {},
      menuBarText: updatedMenuBarText || {},
    });
  } catch (error) {
    console.error("[ERROR] Updating Menu:", error);
    return errorResponse(
      res,
      process.env.NODE_ENV === "production"
        ? "Failed to update sections. Please try again."
        : error.message,
      500
    );
  }
};

// =========================
// Toggle Button Visibility
// =========================
exports.toggleButtonVisibility = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const existingRecord = await MenuBar.findOne({
      where: { id: 1 },
      transaction,
    });

    if (!existingRecord) {
      await transaction.rollback();
      return errorResponse(res, "No existing MenuBar record found.", 404);
    }

    const newVisibility = !existingRecord.buttonVisibility;

    await existingRecord.update(
      { buttonVisibility: newVisibility },
      { transaction }
    );
    await transaction.commit();

    // Clear Redis cache
    await redisClient.del("menu:data");

    return successResponse(res, "Button visibility changed successfully.", {
      buttonVisibility: newVisibility,
      updatedAt: existingRecord.updatedAt,
    });
  } catch (error) {
    await transaction.rollback();
    console.error("[ERROR] Toggle Button Visibility:", error);
    return errorResponse(res, "Failed to toggle button visibility.", 500);
  }
};

// =========================
// Get Menu Data (with Redis cache)
// =========================
exports.getMenuData = async (req, res) => {
  const cacheKey = "menu:data";

  try {
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      console.log("[DEBUG] Cache hit for menu:data");
      return successResponse(res, "Menu data fetched (cache).", JSON.parse(cached));
    }

    console.log("[DEBUG] Cache miss for menu:data. Fetching from DB...");
    const [menuTopBar, menuBar, menuBarText] = await Promise.all([
      MenuTopBar.findOne({ where: { id: 1 } }),
      MenuBar.findOne({ where: { id: 1 } }),
      MenuBarText.findOne({ where: { id: 1 } }),
    ]);

    if (!menuTopBar || !menuBar || !menuBarText) {
      return errorResponse(res, "Menu configuration is incomplete.", 404);
    }

    const data = {
      menuTopBar: {
        id: menuTopBar.id,
        image: getFullImageUrl(req, menuTopBar.image),
        tabName: menuTopBar.tabName || "",
        createdAt: menuTopBar.createdAt,
        updatedAt: menuTopBar.updatedAt,
      },
      menuBar: {
        id: menuBar.id,
        menuImage: getFullImageUrl(req, menuBar.menuImage),
        companyName: menuBar.companyName || "",
        buttonText: menuBar.buttonText || "",
        buttonLink: menuBar.buttonLink || "",
        buttonVisibility: menuBar.buttonVisibility ?? true,
        createdAt: menuBar.createdAt,
        updatedAt: menuBar.updatedAt,
      },
      menuBarText: {
        id: menuBarText.id,
        home: menuBarText.home || "",
        features: menuBarText.features || "",
        link: menuBarText.link || "",
        pages: menuBarText.pages || "",
        videos: menuBarText.videos || "",
        pricing: menuBarText.pricing || "",
        partner: menuBarText.partner || "",
        FAQs: menuBarText.FAQs || "",
        createdAt: menuBarText.createdAt,
        updatedAt: menuBarText.updatedAt,
      },
    };

    await redisClient.setEx(cacheKey, 3600, JSON.stringify(data));
    return successResponse(res, "Menu data fetched successfully.", data);
  } catch (error) {
    console.error("[ERROR] Get Menu Data:", error);
    return errorResponse(res, "Failed to fetch menu data.", 500);
  }
};


