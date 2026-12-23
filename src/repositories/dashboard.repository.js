const { Op, fn, col } = require('sequelize');
const { User, DigitalService, Subscription, Payment, SharedGroup, GroupMember } = require('../models');

// ---------- Data untuk dashboard User
const findSubscriptionsByUser = (userId) =>
  Subscription.findAll({
    where: { user_id: userId },
    include: [{ model: DigitalService, as: 'service', attributes: ['id', 'name', 'category'] }],
    order: [['next_billing_date', 'ASC']],
  });

async function sumPaymentsByUser(userId, start, end) {
  const total = await Payment.sum('amount', {
    where: { paid_at: { [Op.between]: [start, end] } },
    include: [{ model: Subscription, as: 'subscription', attributes: [], where: { user_id: userId } }],
  });
  return Number(total) || 0;
}

const findGroupsWithMembers = (ownerId) =>
  SharedGroup.findAll({
    where: { owner_id: ownerId },
    include: [{ model: GroupMember, as: 'members', attributes: ['share_amount', 'dues_status'] }],
  });

// ---------- Data untuk dashboard Admin
async function countTotals() {
  const [users, services, activeServices, subscriptions, groups] = await Promise.all([
    User.count({ where: { role: 'USER' } }),
    DigitalService.count(),
    DigitalService.count({ where: { is_active: true } }),
    Subscription.count(),
    SharedGroup.count(),
  ]);
  return { users, services, active_services: activeServices, subscriptions, groups };
}

// Layanan dengan pelanggan terbanyak
const findPopularServices = (limit) =>
  Subscription.findAll({
    attributes: ['service_id', [fn('COUNT', col('Subscription.id')), 'subscriber_count']],
    include: [{ model: DigitalService, as: 'service', attributes: ['name', 'category'] }],
    group: ['Subscription.service_id', 'service.id'],
    order: [[fn('COUNT', col('Subscription.id')), 'DESC']],
    limit,
  });

module.exports = { findSubscriptionsByUser, sumPaymentsByUser, findGroupsWithMembers, countTotals, findPopularServices };
