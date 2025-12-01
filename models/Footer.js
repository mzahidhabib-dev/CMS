const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Footer = sequelize.define("Footer", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            isEmail: true,
        },
    },
    phoneCode: {
        type: DataTypes.STRING(20), // e.g., "+1", "+44", "+91"
        allowNull: false,
    },
    phoneNumber: {
        type: DataTypes.INTEGER.UNSIGNED, // Ensures only positive integers
        allowNull: false,
        validate: {
            isNumeric: true,
        },
    },
}, {
    timestamps: true,
    tableName: "footer",
});

module.exports = Footer;
