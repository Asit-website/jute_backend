const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AccessoryReceiptItem = sequelize.define('AccessoryReceiptItem', {
  receiptId: { type: DataTypes.STRING, allowNull: false },
  name: { type: DataTypes.STRING, allowNull: false },
  color: { type: DataTypes.STRING },
  qty: { type: DataTypes.INTEGER, allowNull: false },
  unit: { type: DataTypes.STRING },
  rate: { type: DataTypes.DECIMAL(12, 2), allowNull: true }
}, {
  timestamps: true
});

module.exports = AccessoryReceiptItem;
