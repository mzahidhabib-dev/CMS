const Footer = require("../models/Footer");
const sequelize = require("../config/db");
const multer = require("multer");
const path = require("path");
const FooterLink = require("../models/FooterLinks");


// const allowedFields = {
//     footerDetails: ["email", "phoneCode", "phoneNumber"],
//     socialLinks: ["title", "link", "imageUrl"],
// };
  
//   const validateInput = (input, section) => {
//     const receivedFields = Object.keys(input);
//     const invalidFields = receivedFields.filter(field => !allowedFields[section].includes(field));
//     return invalidFields;
//   };
  
//   exports.updateFooter = async (req, res) => {
//     const { footerDetails, socialLinks } = req.body;
  
//     // Ensure at least one section is provided
//     if (!footerDetails && !socialLinks) {
//       return res.status(400).json({
//         success: false,
//         message: "No input data provided. Please provide either 'footerDetails' or 'socialLinks'.",
//         data: null,
//       });
//     }
  
//     if (footerDetails && Object.keys(footerDetails).length === 0) {
//         return res.status(400).json({
//           success: false,
//           message: "The 'videosSection' cannot be empty. Please provide anything to update.",
//           data: null,
//         });
//       }

//     if (socialLinks && Object.keys(socialLinks).length === 0) {
//         return res.status(400).json({
//           success: false,
//           message: "The 'socialLinks' cannot be empty. Please provide anything to update.",
//           data: null,
//         });
//       }


//     const transaction = await sequelize.transaction();
//     try {
//       let updatedFooter = null;
//       let updatedSocialLinks = [];
  
//       // Fetch existing data before updating
//       const existingFooter = await Footer.findOne({ where: { id: 1 }, transaction });
//       if (!existingFooter) {
//         await transaction.rollback();
//         return res.status(404).json({
//           success: false,
//           message: "No existing Footer record found to update.",
//         });
//       }
  
//       updatedFooter = existingFooter; // Set default to existing footer
  
//       // Fetch existing social links before updating
//       updatedSocialLinks = await FooterLink.findAll({ attributes: ["title", "link", "image"], transaction });
  
//       // Update Footer Details if provided (must have at least one valid field)
//       if (footerDetails && Object.keys(footerDetails).length > 0) {
//         const invalidFields = validateInput(footerDetails, "footerDetails");
//         if (invalidFields.length > 0) {
//           await transaction.rollback();
//           return res.status(400).json({
//             success: false,
//             message: `Invalid fields in footerDetails: ${invalidFields.join(", ")}`,
//             data: null,
//           });
//         }
  
//         const { email, phoneCode, phoneNumber } = footerDetails;
  
//         // Validate email
//         if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
//           await transaction.rollback();
//           return res.status(400).json({ success: false, message: "Invalid email format." });
//         }
  
//         // Validate phoneCode
//         if (phoneCode !== undefined && !/^\+\d{1,4}$/.test(phoneCode)) {
//           await transaction.rollback();
//           return res.status(400).json({ success: false, message: "Invalid phone code format." });
//         }
  
//         // Validate phoneNumber
//         if (phoneNumber !== undefined && (!/^\d+$/.test(phoneNumber) || parseInt(phoneNumber) <= 0)) {
//           await transaction.rollback();
//           return res.status(400).json({ success: false, message: "Phone number must be a valid positive integer." });
//         }
  
//         // Prepare update data
//         const updateData = {};
//         if (email !== undefined) updateData.email = email;
//         if (phoneCode !== undefined) updateData.phoneCode = phoneCode;
//         if (phoneNumber !== undefined) updateData.phoneNumber = parseInt(phoneNumber);
  
//         if (Object.keys(updateData).length === 0) {
//           await transaction.rollback();
//           return res.status(400).json({
//             success: false,
//             message: "At least one valid field is required in 'footerDetails'.",
//           });
//         }
  
//         await existingFooter.update(updateData, { transaction });
//         updatedFooter = await Footer.findOne({ where: { id: 1 }, transaction }); // Fetch updated footer
//       }
  
//       // Add new Social Links if provided (must have at least one valid entry)
//       if (socialLinks && socialLinks.length > 0) {
//         if (!Array.isArray(socialLinks) || socialLinks.some(link => Object.keys(link).length === 0)) {
//           await transaction.rollback();
//           return res.status(400).json({
//             success: false,
//             message: "Each social link entry must have at least 'title', 'link', and 'imageUrl'.",
//             data: null,
//           });
//         }
  
//         for (const link of socialLinks) {
//           const invalidFields = validateInput(link, "socialLinks");
//           if (invalidFields.length > 0) {
//             await transaction.rollback();
//             return res.status(400).json({
//               success: false,
//               message: `Invalid fields in socialLinks: ${invalidFields.join(", ")}`,
//               data: null,
//             });
//           }
  
//           const { title, link: url, imageUrl } = link;
//           if (!title || !url || !imageUrl) {
//             await transaction.rollback();
//             return res.status(400).json({
//               success: false,
//               message: "Each social link must include 'title', 'link', and 'imageUrl'.",
//             });
//           }
//         }
  
//         // Insert new social links
//         const newLinks = socialLinks.map(({ title, link, imageUrl }) => ({
//           title,
//           link,
//           image: imageUrl,
//         }));
  
//         await FooterLink.bulkCreate(newLinks, { transaction });
  
//         // Fetch updated social links
//         updatedSocialLinks = await FooterLink.findAll({ attributes: ["title", "link", "image"], transaction });
//       }
  
//       await transaction.commit();
  
      


//       return res.status(200).json({
//         success: true,
//         message: "Footer content updated successfully.",
//         data: {
//           footerDetails: updatedFooter,
//           socialLinks: updatedSocialLinks,
//         },
//       });
//     } catch (error) {
//       await transaction.rollback();
//       console.error("[ERROR] Updating Footer Content:", error);
//       return res.status(500).json({
//         success: false,
//         message: "Failed to update footer content. Please try again.",
//         data: null,
//       });
//     }
//   };
  

// Define where to store footer images


exports.updateFooter = async (req, res) => {
  const { email, phoneCode, phoneNumber } = req.body;

  const updateData = {};

  // Validate and assign email
  if (email !== undefined) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email format.",
      });
    }
    updateData.email = email;
  }

  // Validate and assign phoneCode
  if (phoneCode !== undefined) {
    if (!/^\+\d{1,4}$/.test(phoneCode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone code format.",
      });
    }
    updateData.phoneCode = phoneCode;
  }

  // Validate and assign phoneNumber
  if (phoneNumber !== undefined) {
    if (!/^\d+$/.test(phoneNumber) || parseInt(phoneNumber) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Phone number must be a valid positive number.",
      });
    }
    updateData.phoneNumber = parseInt(phoneNumber);
  }

  if (Object.keys(updateData).length === 0) {
    return res.status(400).json({
      success: false,
      message: "No valid fields provided. Please provide at least one of: email, phoneCode, or phoneNumber.",
    });
  }

  try {
    const footer = await Footer.findOne({ where: { id: 1 } });

    if (!footer) {
      return res.status(404).json({
        success: false,
        message: "Footer record not found.",
      });
    }

    await footer.update(updateData);

    return res.status(200).json({
      success: true,
      message: "Footer updated successfully.",
      data: footer,
    });
  } catch (error) {
    console.error("Error updating footer:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while updating the footer.",
      data: null,
    });
  }
};



const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/footer"); // Store in "uploads/footer"
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    },
});

// File filter: Allow only image files
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimeType = allowedTypes.test(file.mimetype);

    if (extName && mimeType) {
        cb(null, true);
    } else {
        cb(new Error("Invalid file type. Only JPEG, JPG, PNG, and GIF are allowed."));
    }
};

// Multer config (single file upload for "image")
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
}).single("image");

exports.uploadFooterImage = (req, res) => {
    upload(req, res, (err) => {
        if (err) {
            console.error("[ERROR] Uploading Footer Image:", err.message);
            return res.status(400).json({ success: false, message: err.message });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, message: "Image file is required." });
        }

        // Construct the image URL
        const imageUrl = `${req.protocol}://${req.get("host")}/uploads/footer/${req.file.filename}`;

        return res.status(200).json({
            success: true,
            message: "Image uploaded successfully.",
            imageUrl,
        });
    });
};

exports.addSocialLink = async (req, res) => {
    const { title, link, imageUrl } = req.body;

    if (!title || !link || !imageUrl) {
        return res.status(400).json({ success: false, message: "Title, link, and image URL are required." });
    }

    try {
        const newFooterLink = await FooterLink.create({
            image: imageUrl, // Store provided image URL
            title,
            link,
        });

        return res.status(201).json({
            success: true,
            message: "Footer link created successfully.",
            data: newFooterLink,
        });
    } catch (error) {
        console.error("[ERROR] Creating Footer Link:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to create footer link.",
        });
    }
};

exports.getFooterContent = async (req, res) => {
  try {
    // Fetch the single Footer record
    const footer = await Footer.findOne();

    // Fetch all FooterLink records
    const footerLinks = await FooterLink.findAll({
      attributes: ["id", "image", "title", "link"],
    });

    // If Footer is missing
    if (!footer) {
      return res.status(404).json({
        success: false,
        message: "Footer information not found.",
      });
    }

    // Build the response
    const response = {
      success: true,
      message: "Footer content fetched successfully.",
      data: {
        id: footer.id,
        email: footer.email,
        phoneCode: footer.phoneCode,
        phoneNumber: footer.phoneNumber,
        socialLinks: footerLinks.map(link => ({
          id: link.id,
          image: link.image,
          title: link.title,
          link: link.link
        }))
      }
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error("[ERROR] Fetching Footer content:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch Footer content. "+ error.message,
    });
  }
};


exports.updateSocialLink = async (req, res) => {
    try {
        // ✅ Check if request body exists and is not empty
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Request body cannot be empty.",
            });
        }

        const { id, ...updateData } = req.body;

        // ✅ Check if ID is provided
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "ID is required to update a footer link.",
            });
        }

        // ✅ Validate ID (should be a number)
        if (isNaN(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid ID. ID must be a number.",
            });
        }

        // ✅ Check if updateData is empty after extracting `id`
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No update data provided.",
            });
        }

        // ✅ Validate allowed fields to prevent unwanted updates
        const allowedFields = ["image", "title", "link"]; // Allowed columns
        const invalidFields = Object.keys(updateData).filter(field => !allowedFields.includes(field));

        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Invalid fields provided: ${invalidFields.join(", ")}.`,
            });
        }

        // ✅ Find the record
        const footerLink = await FooterLink.findByPk(id);

        if (!footerLink) {
            return res.status(404).json({
                success: false,
                message: "Footer link not found.",
            });
        }

        // ✅ Update the fields
        await footerLink.update(updateData);

        return res.status(200).json({
            success: true,
            message: "Footer link updated successfully.",
            data: footerLink,
        });

    } catch (error) {
        console.error("[ERROR] Updating Footer Link:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error. Failed to update footer link.",
            error: error.message,
        });
    }
};


exports.deleteSocialLink = async (req, res) => {
    try {
        const { id } = req.query;

        const footerLink = await FooterLink.findByPk(id);
        if (!footerLink) {
            return res.status(404).json({ success: false, message: "Footer link not found." });
        }

        await footerLink.destroy(); // Soft delete

        return res.status(200).json({
            success: true,
            message: "Footer link deleted successfully.",
        });
    } catch (error) {
        console.error("[ERROR] Deleting Footer Link:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to delete footer link.",
        });
    }
};
