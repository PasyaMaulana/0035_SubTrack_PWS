const { Op } = require('sequelize');
const { GroupMember } = require('../models');

// Anggota satu grup: q mencari nama, status menyaring status iuran
function findAllByGroup(groupId, { q, status }) {
  const where = { group_id: groupId };
  if (q) where.member_name = { [Op.iLike]: `%${q}%` };
  if (status) where.dues_status = status;
  return GroupMember.findAll({ where, order: [['member_name', 'ASC']] });
}

const findOne = (id, groupId) => GroupMember.findOne({ where: { id, group_id: groupId } });
const countByGroup = (groupId) => GroupMember.count({ where: { group_id: groupId } });
const create = (data) => GroupMember.create(data);
const update = (member, data) => member.update(data);
const remove = (member) => member.destroy();

// Mengembalikan semua anggota grup ke BELUM_LUNAS (periode iuran baru)
const resetDues = (groupId) =>
  GroupMember.update({ dues_status: 'BELUM_LUNAS', paid_at: null }, { where: { group_id: groupId } });

module.exports = { findAllByGroup, findOne, countByGroup, create, update, remove, resetDues };
