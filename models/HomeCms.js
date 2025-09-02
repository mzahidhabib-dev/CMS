const { DataTypes } = require("sequelize");
const sequelize  = require("../config/db");

const HomeCMS = sequelize.define(
  "HomeCMS",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    appStoreLink: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    googlePlayLink: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    tableName: "homecms", // ✅ Match database table name
    underscored: false, // ✅ Ensure no snake_case columns
  }
);

module.exports = HomeCMS;
