const { DataTypes } = require('sequelize');
const models = require('../models');
const { Company, User } = models;

async function ensureDefaultAdmin() {
  try {
    // 0. Safely check and add companyId column to tables (bypassing buggy alter: true)
    const { sequelize } = require('./database');
    const queryInterface = sequelize.getQueryInterface();
    for (const key of Object.keys(models)) {
      if (['Company', 'PIProduct', 'POItem', 'ReceiptItem', 'CuttingItem'].includes(key)) continue;
      const Model = models[key];
      if (Model && Model.tableName) {
        const tableName = Model.tableName;
        try {
          const desc = await queryInterface.describeTable(tableName);
          if (!desc.companyId) {
            await queryInterface.addColumn(tableName, 'companyId', {
              type: DataTypes.INTEGER,
              allowNull: true
            });
            console.log(`Successfully added missing companyId column to table: ${tableName}`);
          }
        } catch (err) {
          console.error(`Failed to verify/add companyId column to ${tableName}:`, err.message);
        }
      }
    }

    // Safely check and add permissions column to Users table
    try {
      const userDesc = await queryInterface.describeTable('Users');
      if (!userDesc.permissions) {
        await queryInterface.addColumn('Users', 'permissions', {
          type: DataTypes.TEXT,
          allowNull: true
        });
        console.log('Successfully added missing permissions column to Users table.');
      }
    } catch (err) {
      console.error('Failed to verify/add permissions column to Users table:', err.message);
    }

    // Safely check and add openingDate and openingQty columns to RawMaterials table
    try {
      const rmDesc = await queryInterface.describeTable('RawMaterials');
      if (!rmDesc.openingDate) {
        await queryInterface.addColumn('RawMaterials', 'openingDate', {
          type: DataTypes.STRING,
          allowNull: true
        });
        console.log('Successfully added missing openingDate column to RawMaterials table.');
      }
      if (!rmDesc.openingQty) {
        await queryInterface.addColumn('RawMaterials', 'openingQty', {
          type: DataTypes.INTEGER,
          allowNull: true,
          defaultValue: 0
        });
        console.log('Successfully added missing openingQty column to RawMaterials table.');
      }
    } catch (err) {
      console.error('Failed to verify/add columns to RawMaterials table:', err.message);
    }

    // 1. Ensure Default Company exists
    let defaultCompany = await Company.findByPk(1);
    if (!defaultCompany) {
      defaultCompany = await Company.create({
        id: 1,
        name: 'Default Company',
        email: 'admin@jutecrm.com',
        phone: '1234567890',
        status: 'Active'
      });
      console.log('Default company provisioned (ID: 1).');
    }

    // 2. Migrate existing records: set companyId = 1 for any record where companyId is null
    for (const key of Object.keys(models)) {
      if (['Company', 'PIProduct', 'POItem', 'ReceiptItem', 'CuttingItem'].includes(key)) continue;
      const Model = models[key];
      if (Model && typeof Model.update === 'function') {
        const affectedRows = await Model.update({ companyId: 1 }, { where: { companyId: null } });
        if (affectedRows[0] > 0) {
          console.log(`Migrated ${affectedRows[0]} legacy records to company 1 in ${key}.`);
        }
      }
    }

    // 3. Ensure Default Superadmin exists
    let superadmin = await User.findOne({ where: { role: 'superadmin' } });
    if (!superadmin) {
      superadmin = await User.create({
        email: 'superadmin@jutecrm.com',
        password: 'superadmin',
        role: 'superadmin',
        companyId: null
      });
      console.log('Default superadmin created: superadmin@jutecrm.com / superadmin');
    }

    // 4. Ensure Default Admin exists and is linked to Default Company (ID: 1)
    let admin = await User.findOne({ where: { email: 'admin@jutecrm.com' } });
    if (!admin) {
      admin = await User.create({
        email: 'admin@jutecrm.com',
        password: 'admin',
        role: 'admin',
        companyId: 1
      });
      console.log('Default admin created: admin@jutecrm.com / admin (linked to Company 1)');
    } else if (!admin.companyId) {
      admin.companyId = 1;
      await admin.save();
      console.log('Default admin linked to Company 1.');
    }
  } catch (err) {
    console.error('Failed to run migration/seeding during startup:', err.message);
  }
}

module.exports = { ensureDefaultAdmin };
