const { Sequelize } = require("sequelize");
const MenuTopBar = require("../models/MenuTopBar");
const MenuBar = require("../models/MenuBar");
const MenuBarText = require("../models/MenuBarText");
const sequelize = require("../config/db");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = "uploads/menu"; // Revert to original relative path
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif/;
  const extName = allowedTypes.test(
    path.extname(file.originalname).toLowerCase()
  );
  const mimeType = allowedTypes.test(file.mimetype);

  if (extName && mimeType) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPEG, PNG, and GIF are allowed."));
  }
};

const upload = multer({ storage: storage, fileFilter: fileFilter }).single(
  "image"
);

exports.uploadMenuImage = (req, res) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      console.error("[MULTER ERROR] Uploading Image:", err.message);
      return res.status(400).json({
        success: false,
        message: "Image upload failed due to a file processing error.",
      });
    } else if (err) {
      console.error("[ERROR] Uploading Image:", err.message);
      return res.status(400).json({
        success: false,
        message: err.message || "Failed to upload image.",
      });
    }

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No file uploaded. Please select an image to upload.",
        });
      }

      // const filePath = `/uploads/menu/${req.file.filename}`; // Adjusted to match original setup
         const filePath = `uploads/menu/${req.file.filename}`; 
      const baseUrl =
        process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;
      res.status(200).json({
        success: true,
        message: "Image uploaded successfully.",
        data: {
          imagePath: `${baseUrl}${filePath}`,
        },
      });
    } catch (error) {
      console.error("[ERROR] Handling Uploaded Image:", error.message);
      res.status(500).json({
        success: false,
        message: "Internal server error while handling uploaded image.",
      });
    }
  });
};

const allowedFields = {
  menuTopBar: ["image", "tabName"],
  menuBar: ["menuImage", "companyName", "buttonText", "buttonLink"],
  menuBarText: [
    "home",
    "features",
    "pages",
    "videos",
    "risingStar",
    "FAQs",
    "about" // ✅ Added "about"
  ],
};

const validateInput = (input, section) => {
  const receivedFields = Object.keys(input);
  const invalidFields = receivedFields.filter(
    (field) => !allowedFields[section].includes(field)
  );
  return invalidFields;
};

exports.updateMenu = async (req, res) => {
  try {
    const { menuTopBar, menuBar, menuBarText } = req.body;
    const updatePromises = [];

    if (menuTopBar) {
      const invalidFields = validateInput(menuTopBar, "menuTopBar");
      if (invalidFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid fields in menuTopBar: ${invalidFields.join(", ")}`,
        });
      }

      const { image, tabName } = menuTopBar;
      const updateData = {};
      if (image !== undefined && image.trim() !== "")
        updateData.image = image.trim();
      if (tabName !== undefined && tabName.trim() !== "")
        updateData.tabName = tabName.trim();

      if (Object.keys(updateData).length > 0) {
        updatePromises.push(
          MenuTopBar.update(updateData, { where: { id: 1 } })
        );
      }
    }

    if (menuBar) {
      const invalidFields = validateInput(menuBar, "menuBar");
      if (invalidFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid fields in menuBar: ${invalidFields.join(", ")}`,
        });
      }

      const { menuImage, companyName, buttonText, buttonLink } = menuBar;
      const updateData = {};
      if (menuImage !== undefined && menuImage.trim() !== "")
        updateData.menuImage = menuImage.trim();
      if (companyName !== undefined && companyName.trim() !== "")
        updateData.companyName = companyName.trim();
      if (buttonText !== undefined && buttonText.trim() !== "")
        updateData.buttonText = buttonText.trim();
      if (buttonLink !== undefined && buttonLink.trim() !== "")
        updateData.buttonLink = buttonLink.trim();

      if (Object.keys(updateData).length > 0) {
        updatePromises.push(MenuBar.update(updateData, { where: { id: 1 } }));
      }
    }

    if (menuBarText) {
      const invalidFields = validateInput(menuBarText, "menuBarText");
      if (invalidFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid fields in menuBarText: ${invalidFields.join(", ")}`,
        });
      }

      const updateData = {};
      for (const field of allowedFields.menuBarText) {
        const value = menuBarText[field];
        if (value !== undefined && value.trim() !== "") {
          updateData[field] = value.trim();
        }
      }

      if (Object.keys(updateData).length > 0) {
        updatePromises.push(
          MenuBarText.update(updateData, { where: { id: 1 } })
        );
      }
    }

    await Promise.all(updatePromises);

    const updatedMenuTopBar = await MenuTopBar.findOne({ where: { id: 1 } });
    const updatedMenuBar = await MenuBar.findOne({ where: { id: 1 } });
    const updatedMenuBarText = await MenuBarText.findOne({ where: { id: 1 } });

    return res.status(200).json({
      success: true,
      message: "Sections updated successfully.",
      data: {
        menuTopBar: updatedMenuTopBar || {},
        menuBar: updatedMenuBar || {},
        menuBarText: updatedMenuBarText || {},
      },
    });
  } catch (error) {
    console.error("[ERROR] Updating Sections:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update sections. Please try again.",
      error: error.message,
    });
  }
};

exports.toggleButtonVisibility = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const existingRecord = await MenuBar.findOne({
      where: { id: 1 },
      transaction,
    });

    if (!existingRecord) {
      return res.status(404).json({
        success: false,
        message: "No existing MenuBar record found to update.",
      });
    }

    const newVisibility = !existingRecord.buttonVisibility;

    await existingRecord.update(
      { buttonVisibility: newVisibility },
      { transaction }
    );

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Button visibility changed successfully.",
      data: {
        buttonVisibility: newVisibility,
        updatedAt: existingRecord.updatedAt,
      },
    });
  } catch (error) {
    await transaction.rollback();
    console.error("[ERROR] Toggling Button Visibility:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to toggle button visibility. Please try again.",
    });
  }
};

exports.getMenuData = async (req, res) => {
  try {
    const menuTopBar = await MenuTopBar.findOne();
    const menuBar = await MenuBar.findOne();
    const menuBarText = await MenuBarText.findOne();

    if (!menuTopBar || !menuBar || !menuBarText) {
      return res.status(404).json({
        success: false,
        message: "Some data not found for the menu configuration.",
      });
    }

    const response = {
      success: true,
      message: "Menu data fetched successfully.",
      data: {
        menuTopBar: {
          image: menuTopBar.image,
          tabName: menuTopBar.tabName,
        },
        menuBar: {
          menuImage: menuBar.menuImage,
          companyName: menuBar.companyName,
          buttonText: menuBar.buttonText,
          buttonLink: menuBar.buttonLink,
          buttonVisibility: menuBar.buttonVisibility,
        },
        menuBarText: {
          home: menuBarText.home,
          features: menuBarText.features,
          pages: menuBarText.pages,
          mobilePages: menuBarText.mobilePages,
          videos: menuBarText.videos,
          risingStar: menuBarText.risingStar,
          FAQs: menuBarText.FAQs,
          about: menuBarText.about, // ✅ Added "about"
        },
      },
    };

    res.status(200).json(response);
  } catch (error) {
    console.error("Error fetching menu data:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch menu data. " + error.message,
    });
  }
};

