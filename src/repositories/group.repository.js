const { Op } = require('sequelize');
const { SharedGroup, GroupMember, DigitalService, Subscription } = require('../models');

const includes = [
  { model: DigitalService, as: 'service', attributes: ['id', 'name', 'category'] },
  { model: Subscription, as: 'subscription', attributes: ['id', 'plan_name', 'status'] },
  { model: GroupMember, as: 'members', attributes: ['id', 'share_amount', 'dues_status'] },
];

// Daftar grup milik user, dicari dari nama grup atau nama layanan
function findAllByOwner(ownerId, { q }) {
  const where = { owner_id: ownerId };
  if (q) where[Op.or] = [{ name: { [Op.iLike]: `%${q}%` } }, { '$service.name$': { [Op.iLike]: `%${q}%` } }];
  return SharedGroup.findAll({ where, include: includes, order: [['name', 'ASC']] });
}

// Grup milik user beserta layanan, langganan, dan anggota (untuk ringkasan iuran)
const findOwned = (id, ownerId) => SharedGroup.findOne({ where: { id, owner_id: ownerId }, include: includes });

// Grup milik user tanpa relasi (cukup untuk memeriksa kepemilikan)
const findOwnedPlain = (id, ownerId) => SharedGroup.findOne({ where: { id, owner_id: ownerId } });

const create = (data) => SharedGroup.create(data);
const update = (group, data) => group.update(data);
const remove = (group) => group.destroy();

module.exports = { findAllByOwner, findOwned, findOwnedPlain, create, update, remove };
