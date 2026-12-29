// fixTimestamps.js – remove createdAt/updatedAt columns from 'pis' table
// Run with: node fixTimestamps.js (from the backend folder)
const { sequelize } = require('./database'); // adjust path if needed

(async () => {
  try {
    console.log('Attempting to drop timestamp columns from pis table...');
    await sequelize.query('ALTER TABLE pis DROP COLUMN IF EXISTS createdAt');
    await sequelize.query('ALTER TABLE pis DROP COLUMN IF EXISTS updatedAt');
    console.log('Timestamp columns removed (if they existed).');
  } catch (err) {
    console.error('Error while dropping columns:', err);
  } finally {
    await sequelize.close();
  }
})();
