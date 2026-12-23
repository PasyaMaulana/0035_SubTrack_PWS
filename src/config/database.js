require('dotenv').config({ quiet: true });
const pg = require('pg');
const { DataTypes } = require('sequelize');

// PostgreSQL mengembalikan BIGINT dan DECIMAL sebagai string, diubah menjadi angka.
// DECIMAL diatur lewat Sequelize karena Sequelize memakai parser DECIMAL miliknya sendiri.
pg.types.setTypeParser(20, (value) => parseInt(value, 10)); // BIGINT
DataTypes.postgres.DECIMAL.parse = (value) => parseFloat(value); // DECIMAL

const config = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD || null,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  dialect: 'postgres',
  timezone: '+07:00',
  logging: false,
};

module.exports = {
  development: config,
  test: config,
  production: config,
};
