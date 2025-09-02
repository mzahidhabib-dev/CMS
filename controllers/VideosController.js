const VideosSection = require("../models/VideosSection");
const Videos = require("../models/Videos");
const sequelize = require("../config/db");
const multer = require("multer");
const path = require("path");

// exports.updateVideosSection = async (req, res) => {
//     const transaction = await sequelize.transaction();
//     try {
//         const { title, description } = req.body;

//         const validFields = ["title", "description"];
//         const receivedFields = Object.keys(req.body);

//         // Check for invalid fields
//         const invalidFields = receivedFields.filter(field => !validFields.includes(field));
//         if (invalidFields.length > 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: `Invalid fields provided: ${invalidFields.join(", ")}`,
//             });
//         }

//         // Fetch existing record (assuming only one exists with id = 1)
//         const existingRecord = await VideosSection.findOne({ where: { id: 1 }, transaction });

//         if (!existingRecord) {
//             return res.status(404).json({
//                 success: false,
//                 message: "No existing VideosSection record found to update.",
//             });
//         }

//         // Update fields
//         await existingRecord.update({ title, description }, { transaction });
//         await transaction.commit();

//         return res.status(200).json({
//             success: true,
//             message: "VideosSection updated successfully.",
//             data: existingRecord,
//         });

//     } catch (error) {
//         await transaction.rollback();
//         console.error("[ERROR] Updating VideosSection:", error.message);
//         return res.status(500).json({
//             success: false,
//             message: "Failed to update VideosSection.",
//         });
//     }
// };


// Define where to store the videos

const MAX_VIDEOS = 12;

const allowedFields = {
  videosSection: ['title', 'description'],
  videos: []
};

const validateInput = (input, section) => {
  const receivedFields = Object.keys(input);
  const invalidFields = receivedFields.filter(field => !allowedFields[section].includes(field));
  return invalidFields;
};

exports.updateVideosSection = async (req, res) => {
  const { videosSection, videos } = req.body;

  const isVideosSectionValid = videosSection && typeof videosSection === 'object' && Object.keys(videosSection).length > 0;
  const isVideosValid = Array.isArray(videos) && videos.length > 0 && videos.every(url => typeof url === 'string' && url.trim() !== '');

  if (!isVideosSectionValid && !isVideosValid) {
    return res.status(400).json({
      success: false,
      message: "No valid data provided. Please provide at least one field in 'videosSection' or valid 'videos'.",
      data: null,
    });
  }

  const transaction = await sequelize.transaction();

  try {
    // ✅ Update VideosSection if valid
    if (isVideosSectionValid) {
      const invalidFields = validateInput(videosSection, 'videosSection');
      if (invalidFields.length > 0) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: `Invalid fields in videosSection: ${invalidFields.join(', ')}`,
          data: null,
        });
      }

      const { title, description } = videosSection;
      const updateData = {};
      if (title !== undefined) updateData.title = title.trim();
      if (description !== undefined) updateData.description = description.trim();

      if (Object.keys(updateData).length > 0) {
        await VideosSection.update(updateData, { where: { id: 1 }, transaction });
      }
    }

    // ✅ Add Videos if valid
    if (isVideosValid) {
      const existingVideosCount = await Videos.count({ transaction });
      const remainingCapacity = MAX_VIDEOS - existingVideosCount;

      if (videos.length > remainingCapacity) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: `Cannot upload more than ${MAX_VIDEOS} videos. You can upload ${remainingCapacity} more.`,
          data: null,
        });
      }

      const newVideos = videos.map(url => ({ videoUrl: url.trim() }));
      await Videos.bulkCreate(newVideos, { transaction });
    }

    await transaction.commit();

    const updatedVideosSection = await VideosSection.findOne({ where: { id: 1 } });
    const updatedVideos = await Videos.findAll({ attributes: ['id', 'videoUrl'] });

    return res.status(200).json({
      success: true,
      message: 'Videos content updated successfully.',
      data: {
        videosSection: updatedVideosSection,
        videos: updatedVideos.map(video => ({
          id: video.id,
          videoUrl: video.videoUrl
        }))
      }
    });

  } catch (error) {
    if (transaction) await transaction.rollback();
    console.error('[ERROR] Updating Videos Content:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update videos content. Please try again.',
      data: null
    });
  }
};


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/videos"); // Store in the "uploads/videos" folder
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname)); // Unique filename
    },
});

// File filter to accept only video files with specific extensions
const fileFilter = (req, file, cb) => {
    const allowedTypes = /mp4|mov|avi|mkv/;
    const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimeType = allowedTypes.test(file.mimetype);

    if (extName && mimeType) {
        cb(null, true); // Accept the file
    } else {
        cb(new Error("Invalid file type. Only MP4, MOV, AVI, and MKV are allowed.")); // Reject the file
    }
};

// Multer configuration with a limit of 12 videos and the video file filter
const upload = multer({ 
    storage: storage,
    fileFilter: fileFilter,
    limits: { files: 12 }, // Set the maximum number of files to 12
}).array("videos", 12); // "videos" is the field name in the form

// API to upload videos
exports.uploadVideos = (req, res) => {
    upload(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            // Handle Multer-specific errors like file count exceeding the limit
            if (err.code === 'LIMIT_FILE_COUNT') {
                return res.status(400).json({
                    success: false,
                    message: "You can upload a maximum of 12 videos.",
                });
            }
            console.error("[MULTER ERROR] Uploading Videos:", err.message);
            return res.status(400).json({ success: false, message: "Video upload failed." });
        } else if (err) {
            console.error("[ERROR] Uploading Videos:", err.message);
            return res.status(400).json({ success: false, message: err.message });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: "No videos uploaded." });
        }

        // Construct URLs for uploaded videos
        const videoUrls = req.files.map(file => ({
            videoUrl: `${req.protocol}://${req.get("host")}/uploads/videos/${file.filename}`
        }));

        return res.status(200).json({
            success: true,
            message: "Videos uploaded successfully.",
            data: videoUrls,
        });
    });
};


// exports.saveVideos = async (req, res) => {
//     try {
//         const totalVideos = await Videos.count();
//         if (totalVideos >= 12) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Cannot upload more than 12 videos. Delete some first.",
//             });
//         }

//         let { videoUrls } = req.body;

//         // Ensure videoUrls is parsed correctly
//         if (typeof videoUrls === "string") {
//             try {
//                 videoUrls = JSON.parse(videoUrls);
//             } catch (err) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid JSON format for video URLs.",
//                 });
//             }
//         }

//         if (!Array.isArray(videoUrls) || videoUrls.length === 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: "At least one video URL is required.",
//             });
//         }

//         if (videoUrls.length > 12 - totalVideos) {
//             return res.status(400).json({
//                 success: false,
//                 message: `You can only upload ${12 - totalVideos} more videos.`,
//             });
//         }

//         // Validate each video URL
//         for (const url of videoUrls) {
//             if (typeof url !== "string" || url.trim() === "") {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid video URL(s) provided.",
//                 });
//             }
//         }

//         // Save videos to the database
//         const newVideos = await Videos.bulkCreate(videoUrls.map((url) => ({ videoUrl: url })));

//         return res.status(201).json({
//             success: true,
//             message: `${newVideos.length} video(s) uploaded successfully.`,
//             videos: newVideos,
//         });
//     } catch (error) {
//         console.error("[ERROR] Saving Videos:", error.message);
//         return res.status(500).json({
//             success: false,
//             message: "Server error while saving videos.",
//         });
//     }
// };

exports.deleteVideo = async (req, res) => {
    try {
        const { id } = req.query;

        const video = await Videos.findByPk(id);
        if (!video) {
            return res.status(404).json({ success: false, message: "Video not found." });
        }

        await video.destroy(); // Soft delete
        return res.status(200).json({ success: true, message: "Video deleted successfully." });

    } catch (error) {
        console.error("[ERROR] Deleting Video:", error.message);
        return res.status(500).json({ success: false, message: "Failed to delete video." });
    }
};


exports.getAllVideosSection = async (req, res) => {
  try {
    // Fetch single VideosSection record
    const videosSection = await VideosSection.findOne();

    // Fetch all Videos
    const videos = await Videos.findAll({
      attributes: ["id", "videoUrl"],
      where: { deletedAt: null } // If paranoid is enabled
    });

    // Check if videosSection not found
    if (!videosSection) {
      return res.status(404).json({
        success: false,
        message: "Video section content not found.",
      });
    }

    // Build final response
    const response = {
      success: true,
      message: "Videos section fetched successfully.",
      data: {
        id: videosSection.id,
        title: videosSection.title,
        description: videosSection.description,
        videos: videos.map(video => ({
          id: video.id,
          videoUrl: video.videoUrl
        }))
      }
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error("[ERROR] Fetching Videos Section:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch videos section. "+error.message,
    });
  }
};

