const sequelize = require("../config/db");
const multer = require("multer");
const path = require("path");
const MobileAppImage = require("../models/MobileAppImages");
const MobileAppPage = require("../models/MobileAppPages");

// exports.updateMobileAppPage = async (req, res) => {
//     const transaction = await sequelize.transaction();
//     try {
//         const { title, description } = req.body;
//  console.log(title, description);
//         // Define valid fields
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

//         // Validate each field
//         const validateField = (field, value) => {
//             if (value !== undefined && (typeof value !== "string" || value.trim() === "")) {
//                 return `${field} must be a non-empty string.`;
//             }
//             return null;
//         };

//         for (const [field, value] of Object.entries(req.body)) {
//             const validationError = validateField(field, value);
//             if (validationError) {
//                 return res.status(400).json({
//                     success: false,
//                     message: validationError,
//                 });
//             }
//         }

//         // Prepare updated fields
//         let updatedFields = {};
//         if (title) updatedFields.title = title.trim();
//         if (description) updatedFields.description = description.trim();

//         // Fetch the existing record (assuming a single row exists with id = 1)
//         const existingRecord = await MobileAppPage.findOne({ where: { id: 1 }, transaction });

//         if (existingRecord) {
//             // Update only provided fields
//             await existingRecord.update(updatedFields, { transaction });

//             // Commit transaction
//             await transaction.commit();

//             // Fetch the updated record
//             const updatedRecord = await MobileAppPage.findOne({ where: { id: 1 } });

//             return res.status(200).json({
//                 success: true,
//                 message: "MobileAppPage updated successfully.",
//                 data: updatedRecord,
//             });
//         } else {
//             return res.status(404).json({
//                 success: false,
//                 message: "No existing MobileAppPage record found to update.",
//             });
//         }
//     } catch (error) {
//         await transaction.rollback();
//         console.error("[ERROR] Updating MobileAppPage:", error.message);
//         return res.status(500).json({
//             success: false,
//             message: "Failed to update MobileAppPage. Please try again.",
//         });
//     }
// };


exports.updateMobilePage = async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
        const { title, description, imageUrls } = req.body;

        const validFields = ["title", "description", "imageUrls"];
        const receivedFields = Object.keys(req.body);

        const invalidFields = receivedFields.filter(field => !validFields.includes(field));
        if (invalidFields.length > 0) {
            await transaction.rollback();
            return res.status(400).json({
                success: false,
                message: `Invalid fields provided: ${invalidFields.join(", ")}.`,
            });
        }

        const updatedFields = {};

        // Handle title
        if (title !== undefined) {
            if (typeof title !== "string") {
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: "Title must be a string.",
                });
            }
            if (title.trim() !== "") {
                updatedFields.title = title.trim();
            }
        }

        // Handle description
        if (description !== undefined) {
            if (typeof description !== "string") {
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: "Description must be a string.",
                });
            }
            if (description.trim() !== "") {
                updatedFields.description = description.trim();
            }
        }

        // Get existing record
        const existingRecord = await MobileAppPage.findOne({ where: { id: 1 }, transaction });
        if (!existingRecord) {
            await transaction.rollback();
            return res.status(404).json({
                success: false,
                message: "No existing MobileAppPage record found to update.",
            });
        }

        // Only update non-empty fields
        if (Object.keys(updatedFields).length > 0) {
            await existingRecord.update(updatedFields, { transaction });
        }

        // Handle imageUrls
        if (imageUrls !== undefined) {
            let parsedImageUrls = imageUrls;

            if (typeof parsedImageUrls === "string") {
                try {
                    parsedImageUrls = JSON.parse(parsedImageUrls);
                } catch {
                    await transaction.rollback();
                    return res.status(400).json({
                        success: false,
                        message: "Invalid JSON format for image URLs.",
                    });
                }
            }

            if (!Array.isArray(parsedImageUrls)) {
                await transaction.rollback();
                return res.status(400).json({
                    success: false,
                    message: "imageUrls must be an array.",
                });
            }

            // Skip updating if array is empty
            if (parsedImageUrls.length > 0) {
                for (const url of parsedImageUrls) {
                    if (typeof url !== "string" || url.trim() === "") {
                        await transaction.rollback();
                        return res.status(400).json({
                            success: false,
                            message: "All image URLs must be non-empty strings.",
                        });
                    }
                }

                const totalImages = await MobileAppImage.count({ transaction });
                if (totalImages + parsedImageUrls.length > 12) {
                    await transaction.rollback();
                    return res.status(400).json({
                        success: false,
                        message: `You can only upload ${12 - totalImages} more images.`,
                    });
                }

                await MobileAppImage.bulkCreate(
                    parsedImageUrls.map(url => ({ imageUrl: url })),
                    { transaction }
                );
            }
        }

        await transaction.commit();

        // Return full data after update
        const finalData = await MobileAppPage.findOne({ where: { id: 1 } });
        const allImages = await MobileAppImage.findAll({ attributes: ["id", "imageUrl"] });
        const imageUrlsList = allImages.map(img => ({ id: img.id, imageUrl: img.imageUrl }));

        return res.status(200).json({
            success: true,
            message: "MobileAppPage updated successfully.",
            data: {
                title: finalData.title,
                description: finalData.description,
                imageUrls: imageUrlsList,
            },
        });

    } catch (error) {
        await transaction.rollback();
        console.error("[ERROR] Updating MobileAppPage:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to update MobileAppPage. Please try again.",
        });
    }
};



const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/mobilePages");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

// File Filter: Only Images Allowed
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif/;
  const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimeType = allowedTypes.test(file.mimetype);

  if (extName && mimeType) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPEG, PNG, and GIF are allowed."));
  }
};

// Multer Upload: Accepts up to 12 images
const upload = multer({ storage: storage, fileFilter: fileFilter }).array("images", 12);

exports.uploadMobileAppImages = (req, res) => {
  upload(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      console.error("[MULTER ERROR] Uploading Images:", err.message);
      return res.status(400).json({
        success: false,
        message: "Image upload failed due to a file processing error.",
      });
    } else if (err) {
      console.error("[ERROR] Uploading Images:", err.message);
      return res.status(400).json({
        success: false,
        message: err.message || "Failed to upload images.",
      });
    }

    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "At least one image must be uploaded.",
        });
      }

      if (req.files.length > 12) {
        return res.status(400).json({
          success: false,
          message: "You can upload a maximum of 12 images.",
        });
      }

      // Construct URLs for uploaded images
      const imagePaths = req.files.map(file => ({
        imageUrl: `${req.protocol}://${req.get("host")}/uploads/mobilePages/${file.filename}`
      }));

      res.status(200).json({
        success: true,
        message: "Images uploaded successfully.",
        data: imagePaths,
      });
    } catch (error) {
      console.error("[ERROR] Handling Uploaded Images:", error.message);
      res.status(500).json({
        success: false,
        message: "Internal server error while handling uploaded images.",
      });
    }
  });
};


// exports.saveMobileAppImages = async (req, res) => {
//   try {
//     const totalImages = await MobileAppImage.count();

//     // Check if the image limit has been reached
//     if (totalImages >= 12) {
//       return res.status(400).json({
//         success: false,
//         message: "Cannot upload more than 12 images. Delete some first."
//       });
//     }

//     let { imageUrls } = req.body;

//     // Ensure imageUrls is parsed correctly
//     if (typeof imageUrls === 'string') {
//       try {
//         imageUrls = JSON.parse(imageUrls);
//       } catch (err) {
//         return res.status(400).json({
//           success: false,
//           message: "Invalid JSON format for image URLs."
//         });
//       }
//     }

//     // Validate imageUrls
//     if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
//       return res.status(400).json({
//         success: false,
//         message: "At least one image URL is required."
//       });
//     }

//     // Check if upload limit is exceeded
//     if (imageUrls.length > 12 - totalImages) {
//       return res.status(400).json({
//         success: false,
//         message: `You can only upload ${12 - totalImages} more images.`
//       });
//     }

//     // Validate each image URL
//     for (const url of imageUrls) {
//       if (typeof url !== "string" || url.trim() === "") {
//         return res.status(400).json({
//           success: false,
//           message: "Invalid image URL(s) provided."
//         });
//       }
//     }

//     // Save images to the database
//     const newImages = await MobileAppImage.bulkCreate(imageUrls.map(url => ({ imageUrl: url })));

//     return res.status(201).json({
//       success: true,
//       message: `${newImages.length} image(s) uploaded successfully.`,
//       images: newImages
//     });

//   } catch (error) {
//     console.error("[ERROR] Saving Images:", error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Server error while saving images."
//     });
//   }
// };


exports.deleteMobileAppImage = async (req, res) => {
  try {
      const { id } = req.query;

      // Find existing MobileAppImage record
      const mobileAppImage = await MobileAppImage.findByPk(id);
      if (!mobileAppImage) {
          return res.status(404).json({ success: false, message: "MobileAppImage not found." });
      }

      // Soft delete the record
      await mobileAppImage.destroy();

      return res.status(200).json({ success: true, message: "MobileAppImage deleted successfully." });
  } catch (error) {
      console.error("[ERROR] Deleting MobileAppImage:", error.message);
      return res.status(500).json({ success: false, message: "Failed to delete MobileAppImage." });
  }
};


exports.getMobileAppContent = async (req, res) => {
  try {
    // Fetch the single MobileAppPage record
    const mobileAppPage = await MobileAppPage.findOne();

    // Fetch all MobileAppImage records
    const mobileAppImages = await MobileAppImage.findAll();

    // If MobileAppPage not found
    if (!mobileAppPage) {
      return res.status(404).json({
        success: false,
        message: 'Mobile App page content not found.',
      });
    }

    // Build the response
    const response = {
      success: true,
      message: 'Mobile App page content fetched successfully.',
      data: {
        id: mobileAppPage.id,
        title: mobileAppPage.title,
        description: mobileAppPage.description,
        imageUrls: mobileAppImages.map(image => ({
          id: image.id,
          imageUrl: image.imageUrl
        }))
      }
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error("[ERROR] Fetching MobileAppPage and MobileAppImages:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch Mobile App content." + error.message, 
    });
  }
};
