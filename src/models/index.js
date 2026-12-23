'use strict';

const Sequelize = require('sequelize');
const env = process.env.NODE_ENV || 'development';
const config = require('../config/database')[env];
const db = {};

const sequelize = config.use_env_variable
  ? new Sequelize(process.env[config.use_env_variable], config)
  : new Sequelize(config.database, config.username, config.password, config);

// Didaftarkan satu per satu supaya semua file model pasti ikut terbawa saat deploy ke Vercel
const models = [
  require('./user'),
  require('./digitalservice'),
  require('./subscription'),
  require('./payment'),
  require('./sharedgroup'),
  require('./groupmember'),
];

models.forEach((define) => {
  const model = define(sequelize, Sequelize.DataTypes);
  db[model.name] = model;
});

Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) db[modelName].associate(db);
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
