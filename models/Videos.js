const { DataTypes } = require("sequelize");
const sequelize = require("../config/db"); // Import your database config

const Video = sequelize.define("Video", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    videoUrl: {
        type: DataTypes.STRING(500),
        allowNull: false,
    },
}, {
    timestamps: true,   // Adds createdAt & updatedAt
    paranoid: true,     // Enables soft delete (deletedAt)
    tableName: "videos",
});

module.exports = Video;
