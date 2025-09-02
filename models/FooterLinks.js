const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const FooterLink = sequelize.define("FooterLink", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    image: {
        type: DataTypes.STRING(500),
        allowNull: false,
        // validate: {
        //     isUrl: true, 
        // },
    },
    title: {
        type: DataTypes.STRING(255),
        allowNull: false,
    },
    link: {
        type: DataTypes.STRING(500),
        allowNull: false,
    },
}, {
    timestamps: true,   
    paranoid: true,     
    tableName: "footerlinks",
});

module.exports = FooterLink;
