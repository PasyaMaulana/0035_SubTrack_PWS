const { User } = require('../models');

const findById = (id) => User.findByPk(id);
const findByEmail = (email) => User.findOne({ where: { email } });
const create = (data) => User.create(data);
const update = (user, data) => user.update(data);

module.exports = { findById, findByEmail, create, update };