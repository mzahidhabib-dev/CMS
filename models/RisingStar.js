const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const RisingStar = sequelize.define("RisingStar", {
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
  title1: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  description1: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  title2: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  description2: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  buttonText: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  buttonLink: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
}, {
  tableName: "risingstars", // ✅ Match database table name
  timestamps: true,  // Enables createdAt & updatedAt
  paranoid: true,  // Enables soft delete (deletedAt)
});

module.exports = RisingStar;
