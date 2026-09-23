const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RawMaterial = sequelize.define('RawMaterial', {
  companyId: { type: DataTypes.INTEGER, allowNull: true },
  name: { type: DataTypes.STRING, allowNull: false },
  color: { type: DataTypes.STRING, defaultValue: '' },
  uom: { type: DataTypes.STRING, defaultValue: 'KG' },
  description: { type: DataTypes.TEXT, defaultValue: '' },
  status: { type: DataTypes.ENUM('Active', 'Inactive'), defaultValue: 'Active' },
  openingDate: { type: DataTypes.STRING, allowNull: true },
  openingQty: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 }
}, {
  indexes: [
    {
      unique: true,
      fields: ['name', 'color'],
      name: 'unique_material_name_color'
    }
  ]
});

module.exports = RawMaterial;
