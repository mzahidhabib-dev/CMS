const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Partner = sequelize.define("Partner", {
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
    buttonTitle: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    refLink: {
        type: DataTypes.STRING,
        allowNull: false,
    }
}, {
    tableName: "partner",
    timestamps: true
});

module.exports = Partner;
