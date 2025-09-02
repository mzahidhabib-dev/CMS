const FAQsSection = require("../models/FAQsSection");
const FAQs = require("../models/FAQs");
const sequelize = require("../config/db");

exports.updateFAQsSection = async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
        const { title, description } = req.body;

        const validFields = ["title", "description"];
        const receivedFields = Object.keys(req.body);

        // No fields provided
        if (receivedFields.length === 0) {
            await transaction.rollback();
            return res.status(400).json({
                success: false,
                message: "No data provided to update.",
            });
        }

        // Check for invalid fields
        const invalidFields = receivedFields.filter(field => !validFields.includes(field));
        if (invalidFields.length > 0) {
            await transaction.rollback();
            return res.status(400).json({
                success: false,
                message: `Invalid fields provided: ${invalidFields.join(", ")}.`,
            });
        }

        // Prepare fields to update (only non-empty trimmed strings)
        const updatedFields = {};
        for (const [field, value] of Object.entries(req.body)) {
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

        if (Object.keys(updatedFields).length === 0) {
            await transaction.rollback();
            return res.status(400).json({
                success: false,
                message: "No valid non-empty fields provided to update.",
            });
        }

        // Fetch existing record (assumes only one exists)
        const existingRecord = await FAQsSection.findOne({ where: { id: 1 }, transaction });

        if (!existingRecord) {
            await transaction.rollback();
            return res.status(404).json({
                success: false,
                message: "No existing FAQsSection record found to update.",
            });
        }

        // Update and commit
        await existingRecord.update(updatedFields, { transaction });
        await transaction.commit();

        // Get updated record
        const updatedRecord = await FAQsSection.findOne({ where: { id: 1 } });

        return res.status(200).json({
            success: true,
            message: "FAQsSection updated successfully.",
            data: updatedRecord,
        });

    } catch (error) {
        await transaction.rollback();
        console.error("[ERROR] Updating FAQsSection:", error.message);
        return res.status(500).json({
            success: false,
            message: "An error occurred while updating FAQsSection. Please try again later.",
        });
    }
};


exports.createFAQ = async (req, res) => {
    try {
        const { question, answer } = req.body;

        // Validate input
        if (!question) {
            return res.status(400).json({ success: false, message: "Question is required." });
        }
        if ( typeof question !== "string" || question.trim() === "") {
            return res.status(400).json({ success: false, message: "Question must be a non-empty string." });
        }

        if (!answer || typeof answer !== "string" || answer.trim() === "") {
            return res.status(400).json({ success: false, message: "Answer is required." });
        }
        if ( typeof answer !== "string" || answer.trim() === "") {
            return res.status(400).json({ success: false, message: "Answer must be a non-empty string." });
        }

        // Create FAQ record
        const newFAQ = await FAQs.create({ question: question.trim(), answer: answer.trim() });

        return res.status(201).json({ success: true, message: "FAQ created successfully.", data: newFAQ });
    } catch (error) {
        console.error("[ERROR] Creating FAQ:", error.message);
        return res.status(500).json({ success: false, message: "Failed to create FAQ." });
    }
};

exports.getFAQsContent = async (req, res) => {
  try {
    // Fetch the single FAQsSection record
    const faqsSection = await FAQsSection.findOne();

    // Fetch all FAQs
    const faqs = await FAQs.findAll();

    // If FAQsSection is missing
    if (!faqsSection) {
      return res.status(404).json({
        success: false,
        message: 'FAQs Section not found.',
      });
    }

    // Build the response
    const response = {
      success: true,
      message: 'FAQs Section fetched successfully.',
      data: {
        id: faqsSection.id,
        title: faqsSection.title,
        description: faqsSection.description,
        faqs: faqs.map(faq => ({
          id: faq.id,
          question: faq.question,
          answer: faq.answer
        }))
      }
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error("[ERROR] Fetching FAQs content:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch FAQs content. "+ error.message,  
    });
  }
};


exports.updateFAQ = async (req, res) => {
    try {
        const { id, question, answer } = req.body;

        // Validate ID
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Valid FAQ ID must be provided.",
            });
        }
        if (typeof id !== "number"|| isNaN(id)) {
            return res.status(400).json({
                success: false,
                message: "ID must be a number provided.",
            });
        }

        // Check if any field is provided
        if (question === undefined && answer === undefined) {
            return res.status(400).json({
                success: false,
                message: "No data provided to update.",
            });
        }

        // Find the FAQ
        const faq = await FAQs.findByPk(id);
        if (!faq) {
            return res.status(404).json({
                success: false,
                message: "FAQ not found.",
            });
        }

        // Validate and prepare fields
        const updatedFields = {};

        if (question !== undefined) {
            if (typeof question !== "string" || question.trim() === "") {
                return res.status(400).json({
                    success: false,
                    message: "Question must be a non-empty string.",
                });
            }
            updatedFields.question = question.trim();
        }

        if (answer !== undefined) {
            if (typeof answer !== "string" || answer.trim() === "") {
                return res.status(400).json({
                    success: false,
                    message: "Answer must be a non-empty string.",
                });
            }
            updatedFields.answer = answer.trim();
        }

        // Update the FAQ
        await faq.update(updatedFields);

        return res.status(200).json({
            success: true,
            message: "FAQ updated successfully.",
            data: faq,
        });

    } catch (error) {
        console.error("[ERROR] Updating FAQ:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update FAQ. Please try again later.",
        });
    }
};



exports.deleteFAQ = async (req, res) => {
    try {
        const { id } = req.query;
        // Find the FAQ
        const faq = await FAQs.findByPk(id);
        if (!faq) {
            return res.status(404).json({ success: false, message: "FAQ not found." });
        }

        // Soft delete the FAQ
        await faq.destroy();

        return res.status(200).json({ success: true, message: "FAQ deleted successfully." });
    } catch (error) {
        console.error("[ERROR] Deleting FAQ:", error.message);
        return res.status(500).json({ success: false, message: "Failed to delete FAQ." });
    }
};
