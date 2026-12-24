require('dotenv').config({ quiet: true });
const pg = require('pg');
const { DataTypes } = require('sequelize');

// PostgreSQL mengembalikan BIGINT dan DECIMAL sebagai string, diubah menjadi angka.
// DECIMAL diatur lewat Sequelize karena Sequelize memakai parser DECIMAL miliknya sendiri.
pg.types.setTypeParser(20, (value) => parseInt(value, 10)); // BIGINT
DataTypes.postgres.DECIMAL.parse = (value) => parseFloat(value); // DECIMAL

// Database lokal di laptop
const local = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD || null,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  dialect: 'postgres',
  timezone: '+07:00',
  logging: false,
};

// URL dari Vercel Storage berakhiran "?sslmode=require&...", yang menimpa pengaturan ssl di bawah
// dan membuat koneksi gagal. Bagian setelah "?" dibuang, SSL tetap aktif lewat dialectOptions.
if (process.env.POSTGRES_URL) {
  process.env.POSTGRES_URL = process.env.POSTGRES_URL.split('?')[0];
}

// Database cloud (Supabase), dipakai saat berjalan di Vercel
const production = {
  use_env_variable: 'POSTGRES_URL',
  dialect: 'postgres',
  timezone: '+07:00',
  logging: false,
  dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
  pool: { max: 3, min: 0, idle: 10000 }, // kecil karena Vercel bisa menjalankan banyak instance
};

module.exports = { development: local, test: local, production };