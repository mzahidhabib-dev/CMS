const  RisingStar  = require("../models/RisingStar"); // Import the RisingStar model
const  sequelize  = require("../config/db"); // Import database connection

exports.updateRisingStar = async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
        const {
            title, description, title1, description1, title2,
            description2, buttonText, buttonLink
        } = req.body;

        // Define valid fields
        const validFields = [
            "title", "description", "title1", "description1",
            "title2", "description2", "buttonText", "buttonLink"
        ];
        const receivedFields = Object.keys(req.body);

        // Check for invalid fields
        const invalidFields = receivedFields.filter(field => !validFields.includes(field));
        if (invalidFields.length > 0) {
            await transaction.rollback();
            return res.status(400).json({
                success: false,
                message: `Invalid fields provided: ${invalidFields.join(", ")}`,
            });
        }

        // Prepare fields to update (only non-empty strings)
        const updatedFields = {};
        for (const [field, value] of Object.entries(req.body)) {
            if (value !== undefined) {
                if (typeof value !== "string") {
                    await transaction.rollback();
                    return res.status(400).json({
                        success: false,
                        message: `${field} must be a string.`,
                    });
                }
                if (value.trim() !== "") {
                    updatedFields[field] = value.trim();
                }
            }
        }

        // Handle case where no valid field was provided
        if (Object.keys(updatedFields).length === 0) {
            await transaction.rollback();
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update."
            });
        }

        // Fetch existing record
        const existingRecord = await RisingStar.findOne({ where: { id: 1 }, transaction });

        if (!existingRecord) {
            await transaction.rollback();
            return res.status(404).json({
                success: false,
                message: "No existing RisingStar record found to update.",
            });
        }

        // Update and commit
        await existingRecord.update(updatedFields, { transaction });
        await transaction.commit();

        const updatedRecord = await RisingStar.findOne({ where: { id: 1 } });

        return res.status(200).json({
            success: true,
            message: "RisingStar updated successfully.",
            data: updatedRecord,
        });

    } catch (error) {
        await transaction.rollback();
        console.error("[ERROR] Updating RisingStar:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to update RisingStar. Please try again.",
        });
    }
};


exports.getRisingStarContent = async (req, res) => {
  try {
    // Fetch the single RisingStar record
    const risingStar = await RisingStar.findOne();

    // If RisingStar not found
    if (!risingStar) {
      return res.status(404).json({
        success: false,
        message: 'Rising Star content not found.',
      });
    }

    // Build the response
    const response = {
      success: true,
      message: 'Rising Star content fetched successfully.',
      data: {
        id: risingStar.id,
        title: risingStar.title,
        description: risingStar.description,
        title1: risingStar.title1,
        description1: risingStar.description1,
        title2: risingStar.title2,
        description2: risingStar.description2,
        buttonText: risingStar.buttonText,
        buttonLink: risingStar.buttonLink
      }
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error("[ERROR] Fetching Rising Star content:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch Rising Star content. " + error.message,
    });
  }
};
