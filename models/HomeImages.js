const { DataTypes } = require("sequelize");
const  sequelize  = require("../config/db");
// const HomeCMS = require("./HomeCms"); // Import HomeCMS model

const HomeImages = sequelize.define(
  "HomeImages",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    homeId: {
      type: DataTypes.INTEGER,
      // references: {
      //   model: HomeCMS,
      //   key: "id",
      // },
      // onDelete: "CASCADE",
      allowNull: true
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
  },
  {
    timestamps: true,
    paranoid: true,
    tableName: "homeimages",

  }
);

module.exports = HomeImages;
