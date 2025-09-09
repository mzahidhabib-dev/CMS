const FAQsSection = require("../models/FAQsSection");
const FAQs = require("../models/FAQs");
const sequelize = require("../config/db");
const { successResponse, errorResponse } = require("../utils/response");

// ========================= 
// Update FAQs Section 
// =========================
exports.updateFAQsSection = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const validFields = ["title", "description"];
    const receivedFields = Object.keys(req.body);

    // No fields provided
    if (receivedFields.length === 0) {
      await transaction.rollback();
      return errorResponse(res, "No data provided to update.", 400);
    }

    // Check for invalid fields
    const invalidFields = receivedFields.filter(
      (field) => !validFields.includes(field)
    );
    if (invalidFields.length > 0) {
      await transaction.rollback();
      return errorResponse(
        res,
        `Invalid fields provided: ${invalidFields.join(", ")}.`,
        400
      );
    }

    // Prepare valid updated fields
   // Prepare valid updated fields
const updatedFields = {};
for (const [field, value] of Object.entries(req.body)) {
  if (typeof value !== "string") {
    await transaction.rollback();
    return errorResponse(res, `${field} must be a string.`, 400);
  }

  // ✅ Ignore empty strings
  if (value.trim() !== "") {
    updatedFields[field] = value.trim();
  }
}


    if (Object.keys(updatedFields).length === 0) {
      await transaction.rollback();
      return errorResponse(res, "No valid non-empty fields provided.", 400);
    }

    // Fetch existing record (assuming only one exists)
    const existingRecord = await FAQsSection.findOne({
      where: { id: 1 },
      transaction,
    });

    if (!existingRecord) {
      await transaction.rollback();
      return errorResponse(res, "No FAQsSection record found to update.", 404);
    }

    // Update and commit
    await existingRecord.update(updatedFields, { transaction });
    await transaction.commit();

    const updatedRecord = await FAQsSection.findOne({ where: { id: 1 } });

    return successResponse(res, "FAQsSection updated successfully.", updatedRecord);
  } catch (error) {
    await transaction.rollback();
    console.error("[ERROR] Updating FAQsSection:", error.stack);
    return errorResponse(res, "An error occurred while updating FAQsSection.", 500);
  }
};

// ========================= 
// Create FAQ 
// =========================
exports.createFAQ = async (req, res) => {
  try {
    const { question, answer } = req.body;

    if (!question || typeof question !== "string" || question.trim() === "") {
      return errorResponse(res, "Question must be a non-empty string.", 400);
    }
    if (!answer || typeof answer !== "string" || answer.trim() === "") {
      return errorResponse(res, "Answer must be a non-empty string.", 400);
    }

    const newFAQ = await FAQs.create({
      question: question.trim(),
      answer: answer.trim(),
    });

    // Return only relevant fields
    const responseData = {
      id: newFAQ.id,
      question: newFAQ.question,
      answer: newFAQ.answer,
    };

    return successResponse(res, "FAQ created successfully.", responseData);
  } catch (error) {
    console.error("[ERROR] Creating FAQ:", error.stack);
    return errorResponse(res, "Failed to create FAQ.", 500);
  }
};

// ========================= 
// Get FAQs Content
//  =========================
exports.getFAQsContent = async (req, res) => {
  try {
    const faqsSection = await FAQsSection.findOne();
    const faqs = await FAQs.findAll();

    if (!faqsSection) {
      return errorResponse(res, "FAQs Section not found.", 404);
    }

    return successResponse(res, "FAQs Section fetched successfully.", {
      id: faqsSection.id,
      title: faqsSection.title,
      description: faqsSection.description,
      faqs: faqs.map((faq) => ({
        id: faq.id,
        question: faq.question,
        answer: faq.answer,
      })),
    });
  } catch (error) {
    console.error("[ERROR] Fetching FAQs content:", error.stack);
    return errorResponse(res, "Failed to fetch FAQs content.", 500);
  }
};

// ========================= 
// Update FAQ 
// =========================
exports.updateFAQ = async (req, res) => {
  try {
    const { id, question, answer } = req.body;

    // Validate ID
    if (!id || typeof id !== "number" || isNaN(id)) {
      return errorResponse(res, "Valid numeric FAQ ID is required.", 400);
    }

    // Must send at least one field
    if (question === undefined && answer === undefined) {
      return errorResponse(res, "No data provided to update.", 400);
    }

    const faq = await FAQs.findByPk(id);
    if (!faq) {
      return errorResponse(res, "FAQ not found.", 404);
    }

    // Build updated fields (ignore empty strings)
    const updatedFields = {};
    if (question !== undefined && typeof question === "string" && question.trim() !== "") {
      updatedFields.question = question.trim();
    }
    if (answer !== undefined && typeof answer === "string" && answer.trim() !== "") {
      updatedFields.answer = answer.trim();
    }

    // If nothing valid to update
    if (Object.keys(updatedFields).length === 0) {
      return errorResponse(res, "No valid non-empty fields provided to update.", 400);
    }

    // Perform update
    await faq.update(updatedFields);

    const responseData = {
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
    };

    return successResponse(res, "FAQ updated successfully.", responseData);
  } catch (error) {
    console.error("[ERROR] Updating FAQ:", error.stack);
    return errorResponse(res, "Failed to update FAQ.", 500);
  }
};

// ========================= 
// Delete FAQ 
// =========================
exports.deleteFAQ = async (req, res) => {
  try {
    const { id } = req.query;
    if (!id) {
      return errorResponse(res, "FAQ ID is required.", 400);
    }

    const faq = await FAQs.findByPk(id);
    if (!faq) {
      return errorResponse(res, "FAQ not found.", 404);
    }

    await faq.destroy();

    return successResponse(res, "FAQ deleted successfully.");
  } catch (error) {
    console.error("[ERROR] Deleting FAQ:", error.stack);
    return errorResponse(res, "Failed to delete FAQ.", 500);
  }
};
