const { sequelize } = require('./config/database');
const { User, Company } = require('./models');

async function run() {
  await sequelize.authenticate();
  const users = await User.findAll({ raw: true });
  const companies = await Company.findAll({ raw: true });
  console.log('--- USERS ---');
  console.log(users);
  console.log('--- COMPANIES ---');
  console.log(companies);
  process.exit(0);
}

run().catch(console.error);
