const sequelize = require("../config/db"); 
const path = require("path")
const multer = require("multer");
const Feature = require("../models/Features");
const FeatureCard = require("../models/FeatureCards");

//in db, columns names are changed to heading, detail. so this api will cause error fix it first.
exports.updateFeature = async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
        const { heading, detail } = req.body;


        if (!('heading' in req.body) && !('detail' in req.body)) {
            return res.status(400).json({
                success: false,
                message: "At least one of 'heading' or 'detail' is required."
            });
        }
        if (!('heading' in req.body) && !('detail' in req.body)) {
            return res.status(400).json({
                success: false,
                message: "At least one of 'heading' or 'detail' is required."
            });
        }
         


        // Define valid fields
        const validFields = ["heading", "detail"];
        const receivedFields = Object.keys(req.body);

        // Check for invalid fields
        const invalidFields = receivedFields.filter(field => !validFields.includes(field));
        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Invalid fields provided: ${invalidFields.join(", ")}`,
            });
        }

        // Validate inputs (must be non-empty strings)
        const errors = {};
        if ('heading' in req.body && (typeof heading !== 'string' || heading.trim() === "")) {
            errors.heading = "Heading must be a non-empty string.";
        }
        if ('detail' in req.body && (typeof detail !== 'string' || detail.trim() === "")) {
            errors.detail = "Detail must be a non-empty string.";
        }

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation failed.",
                errors,
            });
        }

        // Prepare fields to update
        const updatedFields = {};
        if (heading !== undefined) updatedFields.heading = heading.trim();
        if (detail !== undefined) updatedFields.detail = detail.trim();

        // Fetch existing feature (assumes only one record exists with id = 1)
        const existingFeature = await Feature.findOne({ where: { id: 1 }, transaction });

        if (!existingFeature) {
            return res.status(404).json({
                success: false,
                message: "No existing feature record found to update.",
            });
        }

        // Update the feature
        await existingFeature.update(updatedFields, { transaction });
        await transaction.commit();

        // Get updated record
        const updatedFeature = await Feature.findOne({ where: { id: 1 } });

        return res.status(200).json({
            success: true,
            message: "Feature updated successfully.",
            data: updatedFeature,
        });
    } catch (error) {
        await transaction.rollback();
        console.error("[ERROR] Updating Feature:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to update Feature. Please try again.",
        });
    }
};

// **Storage Configuration**
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/features"); // Store in 'uploads/features'
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname)); // Unique filename
    }
});

// **File Type Validation**
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|svg/;
    const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimeType = allowedTypes.test(file.mimetype);

    if (extName && mimeType) {
        cb(null, true);
    } else {
        cb(new Error("Invalid file type. Only JPEG, PNG, GIF, and SVG are allowed."));
    }
};

// **Multer Upload Setup**
const upload = multer({ storage: storage, fileFilter: fileFilter }).single("icon");

// **Upload Feature Icon API**
exports.uploadFeatureIcon = (req, res) => {
    upload(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            console.error("[MULTER ERROR] Uploading Icon:", err.message);
            return res.status(400).json({
                success: false,
                message: "Icon upload failed due to a file processing error.",
            });
        } else if (err) {
            console.error("[ERROR] Uploading Icon:", err.message);
            return res.status(400).json({
                success: false,
                message: err.message || "Failed to upload icon.",
            });
        }

        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "No icon uploaded.",
                });
            }

            // Construct the icon URL (adjusted to match your preferred path format)
            const iconPath = `${req.protocol}://${req.get("host")}/uploads/features/${req.file.filename}`;

            res.status(200).json({
                success: true,
                message: "Icon uploaded successfully.",
                iconPath,
            });
        } catch (error) {
            console.error("[ERROR] Handling Uploaded Icon:", error.message);
            res.status(500).json({
                success: false,
                message: "Internal server error while handling uploaded icon.",
            });
        }
    });
};


// **Create FeatureCard**
exports.createFeatureCard = async (req, res) => {
    try {
        const { icon, title, description } = req.body;

        // Validate input
        if (!icon || typeof title !== "string" || title.trim() === "") {
            return res.status(400).json({ success: false, message: "icon is required and must be a non-empty string." });
        }

        if (!title || typeof title !== "string" || title.trim() === "") {
            return res.status(400).json({ success: false, message: "Title is required and must be a non-empty string." });
        }
        if (!description || typeof description !== "string" || description.trim() === "") {
            return res.status(400).json({ success: false, message: "Description is required and must be a non-empty string." });
        }

        // Create feature card
        const newFeatureCard = await FeatureCard.create({ icon, title: title.trim(), description: description.trim() });

        return res.status(201).json({
            success: true,
            message: "FeatureCard created successfully.",
            data: newFeatureCard,
        });
    } catch (error) {
        console.error("[ERROR] Creating FeatureCard:", error.message);
        return res.status(500).json({ success: false, message: "Failed to create FeatureCard." });
    }
};

exports.getAllFeatureCards = async (req, res) => {
  try {
    // Fetch the single Feature record
    const feature = await Feature.findOne();

    // Fetch all FeatureCard records
    const featureCards = await FeatureCard.findAll();

    // If feature not found
    if (!feature) {
      return res.status(404).json({
        success: false,
        message: 'Feature content not found.',
      });
    }

    // Build the response
    const response = {
      success: true,
      message: 'Feature content fetched successfully.',
      data: {
        feature: {
          id: feature.id,
          heading: feature.heading,
          detail: feature.detail
          // add more fields from Feature model if needed
        },
        featureCards: featureCards.map(card => ({
          id: card.id,
          title: card.title,
          description: card.description,
          icon: card.icon
          // add more fields from FeatureCard model if needed
        }))
      }
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error("[ERROR] Fetching Feature and FeatureCards:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch Feature and FeatureCards. " + error.message,
    });
  }
};


// **Update FeatureCard**
exports.updateFeatureCard = async (req, res) => {
    try {
        const { id, icon, title, description } = req.body;

        // Validate ID
        if (!id) {
            return res.status(400).json({ success: false, message: "FeatureCard ID is required." });
        }

        // Check if ID is a valid number (assuming id is a number, adjust as needed)
        if (isNaN(id)) {
            return res.status(400).json({ success: false, message: "FeatureCard ID must be a valid number." });
        }

        // console.log("Updating FeatureCard with ID:", id);

        // Find existing record
        const featureCard = await FeatureCard.findByPk(id);
        if (!featureCard) {
            return res.status(404).json({ success: false, message: "FeatureCard not found." });
        }

        // Prepare updated fields
        let updatedFields = {};

        // Validate icon (if provided)
        if (icon) {
            // Check if the icon is a valid URL (basic validation for example)
            const urlPattern = /^(https?:\/\/[^\s]+)$/;
            if (!urlPattern.test(icon)) {
                return res.status(400).json({ success: false, message: "Icon URL must be valid." });
            }
            updatedFields.icon = icon.trim();
        }

        // Validate title (if provided)
        if (title) {
            if (title.trim() === "") {
                return res.status(400).json({ success: false, message: "Title cannot be empty." });
            }
            updatedFields.title = title.trim();
        }

        // Validate description (if provided)
        if (description) {
            if (description.trim() === "") {
                return res.status(400).json({ success: false, message: "Description cannot be empty." });
            }
            updatedFields.description = description.trim();
        }

        // Check if any fields are provided
        if (Object.keys(updatedFields).length === 0) {
            return res.status(400).json({ success: false, message: "No valid fields provided for update." });
        }

        // Update the record
        await featureCard.update(updatedFields);

        return res.status(200).json({
            success: true,
            message: "FeatureCard updated successfully.",
            data: featureCard
        });

    } catch (error) {
        console.error("[ERROR] Updating FeatureCard:", error.message);
        return res.status(500).json({ success: false, message: "Failed to update FeatureCard." });
    }
};

// **Delete FeatureCard (Soft Delete)**
exports.deleteFeatureCard = async (req, res) => {
    try {
        const { id } = req.query;

        // Find existing record
        const featureCard = await FeatureCard.findByPk(id);
        if (!featureCard) {
            return res.status(404).json({ success: false, message: "FeatureCard not found." });
        }

        // Soft delete the record
        await featureCard.destroy();

        return res.status(200).json({ success: true, message: "FeatureCard deleted successfully." });
    } catch (error) {
        console.error("[ERROR] Deleting FeatureCard:", error.message);
        return res.status(500).json({ success: false, message: "Failed to delete FeatureCard." });
    }
};
