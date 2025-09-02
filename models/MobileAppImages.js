const { DataTypes } = require("sequelize");
const sequelize = require("../config/db"); // Import your database config

const MobileAppImage = sequelize.define("MobileAppImage", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    imageUrl: {
        type: DataTypes.STRING(500),
        allowNull: false,
    },
}, {
    timestamps: true,   // Adds createdAt & updatedAt
    paranoid: true,     // Enables soft delete (deletedAt)
    tableName: "mobileappimages",
});

module.exports = MobileAppImage;
