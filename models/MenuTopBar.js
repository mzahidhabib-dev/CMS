const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const MenuTopBar = sequelize.define("MenuTopBar", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  image: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  tabName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
}, {
  tableName: "menutopbar",
  timestamps: true,
});

module.exports = MenuTopBar;
