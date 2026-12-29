const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AccessoryPO = sequelize.define('AccessoryPO', {
  companyId: { type: DataTypes.INTEGER, allowNull: true },
  id: { type: DataTypes.STRING, primaryKey: true },
  date: { type: DataTypes.STRING, allowNull: false },
  supplier: { type: DataTypes.STRING, allowNull: false },
  poNo: { type: DataTypes.STRING, allowNull: false, unique: true }
}, {
  timestamps: true
});

module.exports = AccessoryPO;
