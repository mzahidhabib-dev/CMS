const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const MenuBarText = sequelize.define("MenuBarText", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  home: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  features: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  link: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  pages: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  videos: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  pricing: {
    type: DataTypes.STRING,
    allowNull: false,
  },
    partner: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  FAQs: {
    type: DataTypes.STRING,
    allowNull: false,
  },

}, {
  timestamps: true, 
  tableName: "menubartext",
});

module.exports = MenuBarText;
