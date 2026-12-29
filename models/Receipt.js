const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Receipt = sequelize.define('Receipt', {
  companyId: { type: DataTypes.INTEGER, allowNull: true },
  id: { type: DataTypes.STRING, primaryKey: true },
  date: { type: DataTypes.STRING, allowNull: false },
  supplier: { type: DataTypes.STRING, allowNull: false },
  poId: { type: DataTypes.STRING, allowNull: true },
  invoiceNo: { type: DataTypes.STRING, allowNull: true }
});

module.exports = Receipt;

