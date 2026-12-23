const { Op } = require('sequelize');
const { Subscription, DigitalService } = require('../models');

const withService = { model: DigitalService, as: 'service', attributes: ['id', 'name', 'category'] };

// Daftar langganan milik user, bisa disaring status dan dicari dari nama layanan
function findAllByUser(userId, { status, q }) {
  const where = { user_id: userId };
  if (status) where.status = status;
  if (q) where['$service.name$'] = { [Op.iLike]: `%${q}%` };
  return Subscription.findAll({ where, include: [withService], order: [['next_billing_date', 'ASC']] });
}

// Mengambil langganan hanya jika milik user tersebut
const findOwned = (id, userId) =>
  Subscription.findOne({ where: { id, user_id: userId }, include: [withService] });

const create = (data) => Subscription.create(data);
const update = (subscription, data) => subscription.update(data);
const remove = (subscription) => subscription.destroy();

module.exports = { findAllByUser, findOwned, create, update, remove };
