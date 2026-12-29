/**
 * Standalone admin seeder — run once to insert default users into DB.
 * Usage: node seed-admin.js
 */
require('dotenv').config();
const { ensureDatabaseExists, sequelize } = require('./config/database');

async function seedAdmin() {
  try {
    await ensureDatabaseExists();
    await sequelize.authenticate();
    console.log('DB connected.');

    // Use raw queries to avoid model sync issues
    // 1. Ensure Companies table has default company
    await sequelize.query(`
      INSERT INTO Companies (id, name, email, phone, status, createdAt, updatedAt)
      VALUES (1, 'R kumar & company inventory', 'admin@jutecrm.com', '1234567890', 'Active', NOW(), NOW())
      ON DUPLICATE KEY UPDATE name = VALUES(name), updatedAt = NOW();
    `);
    console.log('✓ Default company ensured (ID: 1)');

    // 2. Insert superadmin (no companyId)
    await sequelize.query(`
      INSERT INTO Users (email, password, role, companyId, createdAt, updatedAt)
      VALUES ('superadmin@jutecrm.com', 'superadmin', 'superadmin1234', NULL, NOW(), NOW())
      ON DUPLICATE KEY UPDATE password = 'superadmin', updatedAt = NOW();
    `);
    console.log('✓ Superadmin seeded: superadmin@jutecrm.com / superadmin');

    // 3. Insert admin linked to company 1
    await sequelize.query(`
      INSERT INTO Users (email, password, role, companyId, createdAt, updatedAt)
      VALUES ('admin@jutecrm.com', 'admin', 'admin', 1, NOW(), NOW())
      ON DUPLICATE KEY UPDATE password = 'admin', companyId = 1, updatedAt = NOW();
    `);
    console.log('✓ Admin seeded: admin@jutecrm.com / admin');

    console.log('\nAll done! You can now log in with:');
    console.log('  Admin:      admin@jutecrm.com     / admin');
    console.log('  Superadmin: superadmin@jutecrm.com / superadmin');

    await sequelize.close();
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  }
}

seedAdmin();
