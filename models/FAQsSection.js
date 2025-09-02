
const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const FAQsSection = sequelize.define("FAQsSection", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false
    }
}, {
    timestamps: true, // Enables createdAt and updatedAt
    tableName: 'faqssection',
});

module.exports = FAQsSection;
