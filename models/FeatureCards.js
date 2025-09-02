const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const FeatureCard = sequelize.define("FeatureCard", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    icon: {
        type: DataTypes.STRING, 
        allowNull: false,
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: false,
    }
}, {
    tableName: "featurecards", // ✅ Match database table name
    timestamps: true,
    paranoid: true 
});

module.exports = FeatureCard;
