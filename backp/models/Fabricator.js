const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Fabricator = sequelize.define('Fabricator', {
  companyId: { type: DataTypes.INTEGER, allowNull: true },
  name: { type: DataTypes.STRING, allowNull: false, unique: true },
  gstin: { type: DataTypes.STRING },
  address: { type: DataTypes.TEXT },
  contactNo: { type: DataTypes.STRING },
  status: { type: DataTypes.ENUM('Active', 'Inactive'), defaultValue: 'Active' }
});

module.exports = Fabricator;
