// fixKeys.js – clean up excess indexes on the 'buyers' table
// Run with: node fixKeys.js (from the backend folder)
const { sequelize } = require('./database'); // adjust path if needed

(async () => {
  try {
    // Get existing indexes on buyers
    const [indexes] = await sequelize.query('SHOW INDEX FROM buyers');
    // Determine indexes to keep: primary key and the unique index on name
    const keepNames = new Set();
    indexes.forEach(idx => {
      if (idx.Key_name === 'PRIMARY') keepNames.add(idx.Key_name);
    });
    // Keep the correct unique index on name (assumes column 'name')
    indexes.forEach(idx => {
      if (idx.Column_name === 'name' && idx.Non_unique === 0) {
        keepNames.add(idx.Key_name);
      }
    });
    // Drop any other indexes (excess duplicate unique indexes)
    for (const idx of indexes) {
      const name = idx.Key_name;
      if (!keepNames.has(name)) {
        console.log(`Dropping extra index ${name} on buyers`);
        await sequelize.query(`DROP INDEX \`${name}\` ON buyers`);
      }
    }
    console.log('Index cleanup complete.');
  } catch (err) {
    console.error('Error during index cleanup:', err);
  } finally {
    await sequelize.close();
  }
})();
