const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AccessoryPOItem = sequelize.define('AccessoryPOItem', {
  poId: { type: DataTypes.STRING, allowNull: false },
  name: { type: DataTypes.STRING, allowNull: false },
  color: { type: DataTypes.STRING },
  qty: { type: DataTypes.INTEGER, allowNull: false },
  unit: { type: DataTypes.STRING, defaultValue: 'PCS' },
  rate: { type: DataTypes.DECIMAL(10, 2) }
}, {
  timestamps: true
});

module.exports = AccessoryPOItem;
