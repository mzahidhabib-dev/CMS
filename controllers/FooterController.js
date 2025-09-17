const sequelize = require("../config/db");
const path = require("path");
const multer = require("multer");
const fs = require("fs").promises;
const Footer = require("../models/Footer");
const FooterLink = require("../models/FooterLinks");
const { successResponse, errorResponse } = require("../utils/response");

// =====================================
// Config
// =====================================
const UPLOAD_DIR = path.join(__dirname, "../uploads/footer");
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
      console.error("[ERROR] Ensuring footer upload dir:", err.message);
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
  if (extOk && mimeOk) return cb(null, true);
  cb(new Error("Invalid file type. Only JPEG, PNG, GIF, SVG are allowed."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_ICON_SIZE },
}).single("image");

const handleUpload = (req, res) =>
  new Promise((resolve, reject) => {
    upload(req, res, (err) => (err ? reject(err) : resolve()));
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
// Update Footer (email, phoneCode, phoneNumber)
// =====================================

exports.updateFooter = async (req, res) => {
  try {
    const { email, phoneCode, phoneNumber } = req.body;
    const updateData = {};

    if (email !== undefined) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return errorResponse(res, "Invalid email format.", 400);
      }
      updateData.email = email.trim();
    }

    if (phoneCode !== undefined) {
      if (!/^\+\d{1,4}$/.test(phoneCode)) {
        return errorResponse(res, "Invalid phone code format.", 400);
      }
      updateData.phoneCode = phoneCode.trim();
    }

    if (phoneNumber !== undefined) {
      if (!/^\d+$/.test(phoneNumber) || parseInt(phoneNumber) <= 0) {
        return errorResponse(res, "Phone number must be a valid positive number.", 400);
      }
      updateData.phoneNumber = parseInt(phoneNumber, 10);
    }

    if (Object.keys(updateData).length === 0) {
      return errorResponse(
        res,
        "No valid fields provided. Provide at least one of: email, phoneCode, phoneNumber.",
        400
      );
    }

    const footer = await Footer.findOne({ where: { id: 1 } });
    if (!footer) return errorResponse(res, "Footer record not found.", 404);

    await footer.update(updateData);

    return successResponse(res, "Footer updated successfully.", footer);
  } catch (error) {
    console.error("[ERROR] Updating footer:", error.message);
    return errorResponse(res, "Failed to update footer.", 500);
  }
};

// =====================================
// Create Social Link (upload image + save DB)
// =====================================
exports.addSocialLink = async (req, res) => {
  try {
    await handleUpload(req, res);

    if (!req.file) {
      return errorResponse(res, "Image is required.", 400);
    }

    const { title, link } = req.body;
    if (!title || !link) {
      await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
      return errorResponse(res, "Title and link are required.", 400);
    }

    const webPath = `/uploads/footer/${req.file.filename}`;
    const newLink = await FooterLink.create({
      
      image: webPath,
      title: title.trim(),
      link: link.trim(),
    });

    return successResponse(res, "Footer link created successfully.", {
      id: newLink.id,
      title: newLink.title,
      link: newLink.link,
      image: absoluteUrl(req, newLink.image),
    });
  } catch (err) {
    console.error("[ERROR] Creating Footer Link:", err.message);
    return errorResponse(res, "Failed to create footer link.", 500);
  }
};

// =====================================
// Get Footer + Social Links
// =====================================
exports.getFooterContent = async (req, res) => {
  try {
    const footer = await Footer.findOne();
    if (!footer) return errorResponse(res, "Footer not found.", 404);

    const footerLinks = await FooterLink.findAll();
    const data = {
      id: footer.id,
      email: footer.email,
      phoneCode: footer.phoneCode,
      phoneNumber: footer.phoneNumber,
      socialLinks: footerLinks.map((l) => ({
        id: l.id,
        title: l.title,
        link: l.link,
        image: absoluteUrl(req, l.image),
      })),
    };

    return successResponse(res, "Footer content fetched successfully.", data);
  } catch (error) {
    console.error("[ERROR] Fetching footer content:", error.message);
    return errorResponse(res, "Failed to fetch footer content.", 500);
  }
};

// =====================================
// Update Social Link (replace image safely)
// =====================================
exports.updateSocialLink = async (req, res) => {
  try {
    await handleUpload(req, res);

    const { id } = req.params;
    const { title, link } = req.body;
    if (!id) {
      if (req.file) await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
      return errorResponse(res, "ID is required.", 400);
    }

    const footerLink = await FooterLink.findByPk(id);
    if (!footerLink) {
      if (req.file) await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
      return errorResponse(res, "Footer link not found.", 404);
    }

    let updatedFields = {};
    if (title && title.trim() !== "") updatedFields.title = title.trim();
    if (link && link.trim() !== "") updatedFields.link = link.trim();

    let oldImagePath;
    if (req.file) {
      const newWebPath = `/uploads/footer/${req.file.filename}`;
      oldImagePath = footerLink.image ? path.join(__dirname, "..", footerLink.image) : null;
      updatedFields.image = newWebPath;
    }

    await footerLink.update(updatedFields);

    if (req.file && oldImagePath) {
      await deleteFileIfExists(oldImagePath);
    }

    return successResponse(res, "Footer link updated successfully.", {
      id: footerLink.id,
      title: footerLink.title,
      link: footerLink.link,
      image: absoluteUrl(req, footerLink.image),
    });
  } catch (error) {
    console.error("[ERROR] Updating Footer Link:", error.message);
    if (req.file) {
      await deleteFileIfExists(path.join(UPLOAD_DIR, req.file.filename));
    }
    return errorResponse(res, "Failed to update footer link.", 500);
  }
};

// =====================================
// Delete Social Link (remove DB + file)
// =====================================
exports.deleteSocialLink = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return errorResponse(res, "ID is required.", 400);

    const footerLink = await FooterLink.findByPk(id);
    if (!footerLink) return errorResponse(res, "Footer link not found.", 404);

    const iconPath = footerLink.image;
    await footerLink.destroy();

    if (iconPath) {
      const absPath = path.join(__dirname, "..", iconPath);
      await deleteFileIfExists(absPath);
    }

    return successResponse(res, "Footer link deleted successfully.");
  } catch (error) {
    console.error("[ERROR] Deleting Footer Link:", error.message);
    return errorResponse(res, "Failed to delete footer link.", 500);
  }
};
