const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/db'); 

const MenuBar = sequelize.define('MenuBar', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
    allowNull: false,
  },
  menuImage: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  companyName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  buttonText: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  buttonLink: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  buttonVisibility: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  }
}, {
  timestamps: true, 
  tableName: 'menubar' // Explicitly set the table name

});

module.exports = MenuBar;
