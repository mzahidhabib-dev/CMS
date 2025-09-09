// controllers/VideosController.js
const path = require("path");
const fs = require("fs").promises;
const multer = require("multer");
const sequelize = require("../config/db");
const VideosSection = require("../models/VideosSection");
const Videos = require("../models/Videos");
const { successResponse, errorResponse } = require("../utils/response");

const MAX_VIDEOS = 12;
const UPLOAD_DIR = path.join(__dirname, "../uploads/videos");

/* =========================
   Helpers
   ========================= */
const absoluteUrl = (req, webPath) =>
  `${req.protocol}://${req.get("host")}${webPath}`;

// const resolveAbsolutePathFromWebPath = (webPath) =>
//   path.join(__dirname, "..", webPath.replace(/^\//, ""));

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
  const allowed = /mp4|mov|avi|mkv/;
  const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowed.test(file.mimetype);
  if (extOk && mimeOk) cb(null, true);
  else cb(new Error("Invalid file type. Only MP4, MOV, AVI, MKV allowed."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max per file
}).array("videos", MAX_VIDEOS);


/* =========================
   Update Videos Section (text only)
   ========================= */
exports.updateVideosSection = async (req, res) => {
  const { title, description } = req.body;

  if (!title && !description) {
    return res.status(400).json({
      success: false,
      message: "No valid fields provided to update.",
    });
  }

  const transaction = await sequelize.transaction();
  try {
    const section = await VideosSection.findOne({ where: { id: 1 }, transaction });
    if (!section) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "No VideosSection record found.",
      });
    }

    const updateData = {};
    if (title) updateData.title = title.trim();
    if (description) updateData.description = description.trim();

    await section.update(updateData, { transaction });
    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Videos section updated successfully.",
      data: section,
    });
  } catch (err) {
    await transaction.rollback();
    console.error("[ERROR] updateVideosSection:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update videos section.",
    });
  }
};

/* =========================
   Upload Videos (auto DB save)
   ========================= */
exports.uploadVideos = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      console.error("[UPLOAD ERROR] Videos:", err.message);
      return errorResponse(res, err.message || "Failed to upload videos.", 400);
    }

    try {
      if (!req.files || req.files.length === 0) {
        return errorResponse(res, "At least one video must be uploaded.", 400);
      }

      const existingCount = await Videos.count();
      const remaining = MAX_VIDEOS - existingCount;

      if (remaining <= 0 || req.files.length > remaining) {
        await rollbackUploadedFiles(req.files);
        return errorResponse(
          res,
          `You can only upload ${Math.max(0, remaining)} more video(s).`,
          400
        );
      }

      const saved = await Videos.bulkCreate(
        req.files.map((f) => ({
          videoUrl: `/uploads/videos/${f.filename}`,
        }))
      );

      const data = saved.map((video) => ({
        id: video.id,
        videoUrl: absoluteUrl(req, video.videoUrl),
      }));

      return successResponse(res, "Videos uploaded successfully.", data);
    } catch (e) {
      console.error("[ERROR] Saving Videos:", e);
      await rollbackUploadedFiles(req.files);
      return errorResponse(res, "Internal server error while handling videos.", 500);
    }
  });
};


/* =========================
   Delete Video (DB + file)
   ========================= */
exports.deleteVideo = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ success: false, message: "Video ID is required." });

    const video = await Videos.findByPk(id);
    if (!video) return res.status(404).json({ success: false, message: "Video not found." });

    // Delete file from disk
    await deleteFileIfExists(path.join(__dirname, "..", video.videoUrl));

    // Delete from DB
    await video.destroy();

    return res.status(200).json({ success: true, message: "Video deleted successfully." });
  } catch (err) {
    console.error("[ERROR] deleteVideo:", err);
    return res.status(500).json({ success: false, message: "Failed to delete video." });
  }
};

/* =========================
   Get Videos Section + all videos
   ========================= */
exports.getAllVideosSection = async (req, res) => {
  try {
    const section = await VideosSection.findOne({ where: { id: 1 } });
    const videos = await Videos.findAll({
      attributes: ["id", "videoUrl", "createdAt", "updatedAt"],
      order: [["id", "ASC"]],
    });

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Videos section not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Videos section fetched successfully.",
      data: {
        id: section.id,
        title: section.title,
        description: section.description,
        videos: videos.map((v) => ({
          id: v.id,
          videoUrl: absoluteUrl(req, v.videoUrl),
          createdAt: v.createdAt,
          updatedAt: v.updatedAt,
        })),
      },
    });
  } catch (err) {
    console.error("[ERROR] getAllVideosSection:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch videos section.",
    });
  }
};
