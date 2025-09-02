const { DataTypes } = require("sequelize");
const sequelize = require("../config/db"); // Import your database config

const MobileAppPage = sequelize.define("MobileAppPage", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    title: {
        type: DataTypes.STRING(255),
        allowNull: false,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
}, {
    timestamps: true,  // Adds createdAt & updatedAt
    tableName: "mobileapppages",
});

module.exports = MobileAppPage;
