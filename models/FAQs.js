const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const FAQs = sequelize.define("FAQs", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    question: {
        type: DataTypes.STRING,
        allowNull: false
    },
    answer: {
        type: DataTypes.TEXT,
        allowNull: false
    }
}, {
    tableName: "faqs", // ✅ Match database table name
    timestamps: true, // Enables createdAt and updatedAt
    paranoid: true    // Enables soft delete (deletedAt column)
});

module.exports = FAQs;
