const { Sequelize } = require('sequelize');
const mysql = require('mysql2/promise');
require('dotenv').config();

const host = process.env.DB_HOST || 'localhost';
const user = process.env.DB_USER || 'root';
const password = process.env.DB_PASS || '';
const database = process.env.DB_NAME || 'jute_crm';
const port = process.env.DB_PORT || 3306;

async function ensureDatabaseExists() {
  const connection = await mysql.createConnection({
    host,
    user,
    password,
    port
  });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\`;`);
  } finally {
    await connection.end();
  }

  console.log(`Database "${database}" verified/created successfully.`);
}

const sequelize = new Sequelize(database, user, password, {
  host,
  port,
  dialect: 'mysql',
  retry: {
    max: 3,
    match: [/ECONNRESET/, /ETIMEDOUT/, /EPIPE/, /PROTOCOL_CONNECTION_LOST/],
    backoffBase: 500,
    backoffExponent: 1.5
  },
  logging: false,
  define: {
    timestamps: true
  }
});

module.exports = {
  sequelize,
  ensureDatabaseExists
};
