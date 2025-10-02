const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const PricingFeature = sequelize.define("PricingFeature", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  feature: {
    type: DataTypes.STRING,
    allowNull: false,
  },
}, {
  tableName: "pricingfeatures",
  timestamps: true, 
});

module.exports = PricingFeature;
