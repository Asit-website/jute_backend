const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PO = sequelize.define('PO', {
  companyId: { type: DataTypes.INTEGER, allowNull: true },
  id: { type: DataTypes.STRING, primaryKey: true },
  date: { type: DataTypes.STRING, allowNull: false },
  supplier: { type: DataTypes.STRING, allowNull: false },
  poNo: { type: DataTypes.STRING, allowNull: false, unique: true }
});

module.exports = PO;
