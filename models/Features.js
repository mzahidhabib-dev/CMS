const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Feature = sequelize.define("Feature", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    heading: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    detail: {
        type: DataTypes.TEXT,
        allowNull: false,
    }
}, {
    tableName: "features",
    timestamps: true
});

module.exports = Feature;
