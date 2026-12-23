const { Op } = require('sequelize');
const { DigitalService, Subscription, SharedGroup } = require('../models');

// Daftar layanan dengan pencarian nama (tidak membedakan huruf besar/kecil) dan filter kategori
function findAll({ q, category, activeOnly }) {
  const where = {};
  if (activeOnly) where.is_active = true;
  if (q) where.name = { [Op.iLike]: `%${q}%` };
  if (category) where.category = category;
  return DigitalService.findAll({ where, order: [['name', 'ASC']] });
}

const findById = (id) => DigitalService.findByPk(id);
const findActiveById = (id) => DigitalService.findOne({ where: { id, is_active: true } });
const create = (data) => DigitalService.create(data);
const update = (service, data) => service.update(data);
const remove = (service) => service.destroy();

// Jumlah langganan dan grup yang masih memakai layanan
async function countUsage(serviceId) {
  const [subscriptions, groups] = await Promise.all([
    Subscription.count({ where: { service_id: serviceId } }),
    SharedGroup.count({ where: { service_id: serviceId } }),
  ]);
  return { subscriptions, groups };
}

module.exports = { findAll, findById, findActiveById, create, update, remove, countUsage };
