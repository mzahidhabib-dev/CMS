// models/Pricing.js
const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Pricing = sequelize.define(
  "Pricing",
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
      allowNull: true,
    },
  },
  {
    tableName: "pricing",
    timestamps: true,
    underscored: false, // keep camelCase in JS
  }
);

module.exports = Pricing;
