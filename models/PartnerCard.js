const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const partnercard = sequelize.define("partnercard", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    image: {
        type: DataTypes.STRING, 
        allowNull: false,
    },
    
    description: {
        type: DataTypes.TEXT,
        allowNull: false,
    }
}, {
    tableName: "partnercard", // ✅ Match database table name
    timestamps: true,
});

module.exports = partnercard;
