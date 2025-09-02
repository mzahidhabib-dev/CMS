const HomeImages = require("../models/HomeImages");
const HomeCMS = require("../models/HomeCms");
const sequelize = require("../config/db"); 
const path = require("path");
const multer = require("multer");

// exports.updateHomeCMS = async (req, res) => {
//   const transaction = await sequelize.transaction();
//   try {
//       const { title, description, appStoreLink, googlePlayLink } = req.body;

//       // Define valid fields
//       const validFields = ['title', 'description', 'appStoreLink', 'googlePlayLink'];
//       const receivedFields = Object.keys(req.body);

//       // Check for invalid fields
//       const invalidFields = receivedFields.filter(field => !validFields.includes(field));
//       if (invalidFields.length > 0) {
//           return res.status(400).json({
//               success: false,
//               message: `Invalid fields provided: ${invalidFields.join(", ")}`,
//           });
//       }

//       // Validate each field
//       const validateField = (field, value) => {
//           if (value !== undefined && (typeof value !== 'string' || value.trim() === "")) {
//               return `${field} must be a non-empty string.`;
//           }
//           return null;
//       };

//       for (const [field, value] of Object.entries(req.body)) {
//           const validationError = validateField(field, value);
//           if (validationError) {
//               return res.status(400).json({
//                   success: false,
//                   message: validationError,
//               });
//           }
//       }

//       // Prepare updated fields (camelCase for Sequelize mapping)
//       let updatedFields = {};
//       if (title) updatedFields.title = title.trim();
//       if (description) updatedFields.description = description.trim();
//       if (appStoreLink) updatedFields.appStoreLink = appStoreLink.trim();
//       if (googlePlayLink) updatedFields.googlePlayLink = googlePlayLink.trim();

//       // Fetch the existing record (assuming only one row exists with id = 1)
//       const existingRecord = await HomeCMS.findOne({ where: { id: 1 }, transaction });

//       if (existingRecord) {
//           // Update only the provided fields
//           await existingRecord.update(updatedFields, { transaction });

//           // Commit transaction
//           await transaction.commit();

//           // Fetch the updated record
//           const updatedRecord = await HomeCMS.findOne({ where: { id: 1 } });

//           return res.status(200).json({
//               success: true,
//               message: "HomeCMS updated successfully.",
//               data: updatedRecord,
//           });
//       } else {
//           return res.status(404).json({
//               success: false,
//               message: "No existing HomeCMS record found to update.",
//           });
//       }
//   } catch (error) {
//       await transaction.rollback();
//       console.error("[ERROR] Updating HomeCMS:", error.message);
//       return res.status(500).json({
//           success: false,
//           message: "Failed to update HomeCMS. Please try again.",
//       });
//   }
// };  


// Define allowed fields for HomeCMS



// Define allowed fields for HomeCMS updates


const MAX_IMAGES = 12;
const ALLOWED_FIELDS = ['title', 'description', 'appStoreLink', 'googlePlayLink', 'imageUrls'];

// Function to validate input against allowed fields
const validateInput = (input, allowedFields) => {
  const receivedFields = Object.keys(input);
  const invalidFields = receivedFields.filter(field => !allowedFields.includes(field));
  return invalidFields;
};

exports.updateHome = async (req, res) => {
  try {
    const invalidFields = validateInput(req.body, ALLOWED_FIELDS);
    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields in request: ${invalidFields.join(', ')}.`,
      });
    }

    const { title, description, appStoreLink, googlePlayLink, imageUrls } = req.body;

    // Prepare fields to update only if they are non-empty strings
    const updateData = {};
    for (const field of ALLOWED_FIELDS) {
      if (field !== 'imageUrls' && req.body[field] !== undefined) {
        if (typeof req.body[field] === 'string' && req.body[field].trim() !== '') {
          updateData[field] = req.body[field].trim();
        }
        // Accept empty string but skip updating DB
      }
    }

    // Update HomeCMS if there are valid fields to update
    if (Object.keys(updateData).length > 0) {
      const existingCMS = await HomeCMS.findOne({ where: { id: 1 } });
      if (!existingCMS) {
        return res.status(404).json({
          success: false,
          message: 'No existing HomeCMS record found to update.',
        });
      }
      await existingCMS.update(updateData);
    }

    // Handle image URLs if present
    if (imageUrls !== undefined) {
      let images = typeof imageUrls === 'string' ? JSON.parse(imageUrls) : imageUrls;

      if (!Array.isArray(images)) {
        return res.status(400).json({
          success: false,
          message: 'imageUrls must be an array.',
        });
      }

      if (images.length > 0) {
        // Validate all URLs
        for (const url of images) {
          if (typeof url !== 'string' || url.trim() === '') {
            return res.status(400).json({
              success: false,
              message: 'Invalid image URL(s) provided.',
            });
          }
        }

        // Check total image limit
        const totalImages = await HomeImages.count();
        if (totalImages + images.length > MAX_IMAGES) {
          return res.status(400).json({
            success: false,
            message: `You can only upload ${MAX_IMAGES - totalImages} more images.`,
          });
        }

        // Save images
        await HomeImages.bulkCreate(images.map(url => ({ imageUrl: url })));
      }
      // If imageUrls is [], skip insertion (accepted but ignored)
    }

    // Fetch updated HomeCMS data
    const updatedHomeCMS = await HomeCMS.findOne({ where: { id: 1 } });

    // Fetch all image URLs with IDs
    const allImages = await HomeImages.findAll({ attributes: ['id', 'imageUrl'] });
    const imageUrlsList = allImages.map(img => ({
      id: img.id,
      imageUrl: img.imageUrl
    }));

    return res.status(200).json({
      success: true,
      message: 'Home content updated successfully.',
      data: {
        ...updatedHomeCMS.toJSON(),
        imageUrls: imageUrlsList,
      },
    });

  } catch (error) {
    console.error('[ERROR] Updating Home Content:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update home content. Please try again.',
    });
  }
};




const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/home");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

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

// Allow multiple images (1 to 12)
const upload = multer({ storage: storage, fileFilter: fileFilter }).array("images", 12);

exports.uploadHomeImages = (req, res) => {
  upload(req, res, (err) => {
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

      // Construct URLs for all uploaded images
      const imagePaths = req.files.map(file => ({
        imagePath: `${req.protocol}://${req.get("host")}/uploads/home/${file.filename}`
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

// exports.saveImages = async (req, res) => {
//   try {
//     const totalImages = await HomeImages.count();
    
//     // Check if the image limit has been reached
//     if (totalImages >= 12) {
//       return res.status(400).json({ 
//         success: false, 
//         message: "Cannot upload more than 12 images. Delete some first." 
//       });
//     }

//     let { imageUrls } = req.body;

//     // Ensure imageUrls is parsed from string to array if it's sent as a JSON string
//     if (typeof imageUrls === 'string') {
//       try {
//         imageUrls = JSON.parse(imageUrls);  // Parse the JSON string to an array
//       } catch (err) {
//         return res.status(400).json({ 
//           success: false, 
//           message: "Invalid JSON format for image URLs." 
//         });
//       }
//     }

//     // Ensure imageUrls is an array and not empty
//     if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
//       return res.status(400).json({ 
//         success: false, 
//         message: "At least one image URL is required." 
//       });
//     }

//     // Ensure the number of images doesn't exceed the remaining upload limit
//     if (imageUrls.length > 12 - totalImages) {
//       return res.status(400).json({ 
//         success: false, 
//         message: `You can only upload ${12 - totalImages} more images.` 
//       });
//     }

//     // Validate all image URLs
//     for (const url of imageUrls) {
//       if (typeof url !== "string" || url.trim() === "") {
//         return res.status(400).json({ 
//           success: false, 
//           message: "Invalid image URL(s) provided." 
//         });
//       }
//     }

//     // Save images to the database
//     const newImages = await HomeImages.bulkCreate(imageUrls.map(url => ({ imageUrl: url })));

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


exports.deleteImage = async (req, res) => {
  try {
    const { id } = req.query;  

    if (!id) {
      return res.status(400).json({ success: false, message: "Image ID is required." });
    }

    const image = await HomeImages.findByPk(id);
    
    if (!image) {
      return res.status(404).json({ success: false, message: "Image not found." });
    }

    // Delete the image
    await image.destroy();
    
    return res.status(200).json({ success: true, message: "Image deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error." });
  }
};


exports.getHomeContent = async (req, res) => {
  try {
    // Fetch home CMS content with ID 1 (you can adjust this ID as needed)
    const homeContent = await HomeCMS.findOne({
      where: { id: 1 }, // Change the ID as needed or use a dynamic parameter
    });

    // Fetch all HomeImages independently (since no relation is defined)
    const homeImages = await HomeImages.findAll();

    // Case 1: If no home content is found but images are available
    if (!homeContent && homeImages.length > 0) {
      return res.status(404).json({
        success: false,
        message: 'Home content not found, but images are available.',
        data: {
          imageUrls: homeImages.map(image => ({
            id: image.id,
            imageUrl: image.imageUrl
          }))
        }
      });
    }

    // Case 2: If no home content found and no images either
    if (!homeContent && homeImages.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Home content and images not found.',
      });
    }

    // Case 3: If home CMS content is found but no images available
    if (homeContent && homeImages.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'Home content fetched successfully. No images found.',
        data: {
          id: homeContent.id,
          title: homeContent.title,
          description: homeContent.description,
          appStoreLink: homeContent.appStoreLink,
          googlePlayLink: homeContent.googlePlayLink,
          imageUrls: []  // No images available
        }
      });
    }

    // Case 4: If home content and images are available
    if (homeContent && homeImages.length > 0) {
      return res.status(200).json({
        success: true,
        message: 'Home content fetched successfully.',
        data: {
          id: homeContent.id,
          title: homeContent.title,
          description: homeContent.description,
          appStoreLink: homeContent.appStoreLink,
          googlePlayLink: homeContent.googlePlayLink,
          imageUrls: homeImages.map(image => ({
            id: image.id,
            imageUrl: image.imageUrl
          }))
        }
      });
    }
  } catch (error) {
    console.error('Error fetching home content:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch home content. ' + error.message,
    });
  }
};