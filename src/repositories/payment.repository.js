const { Op } = require('sequelize');
const { Payment } = require('../models');

// Riwayat pembayaran satu langganan: q mencari di metode dan catatan, range menyaring tanggal bayar
function findAllBySubscription(subscriptionId, { q, range }) {
  const where = { subscription_id: subscriptionId };
  if (q) where[Op.or] = [{ method: { [Op.iLike]: `%${q}%` } }, { note: { [Op.iLike]: `%${q}%` } }];
  if (range) where.paid_at = { [Op.gte]: range.start, [Op.lt]: range.end };
  return Payment.findAll({ where, order: [['paid_at', 'DESC'], ['id', 'DESC']] });
}

async function sumBySubscription(subscriptionId) {
  return Number(await Payment.sum('amount', { where: { subscription_id: subscriptionId } })) || 0;
}

const findOne = (id, subscriptionId) => Payment.findOne({ where: { id, subscription_id: subscriptionId } });
const create = (data) => Payment.create(data);
const update = (payment, data) => payment.update(data);
const remove = (payment) => payment.destroy();

module.exports = { findAllBySubscription, sumBySubscription, findOne, create, update, remove };
