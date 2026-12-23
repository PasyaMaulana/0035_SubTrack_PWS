const AppError = require('../utils/AppError');
const { text } = require('../utils/query');
const { addCycle } = require('../utils/date');
const paymentRepository = require('../repositories/payment.repository');
const subscriptionService = require('./subscription.service');

// ?month=2026-12 -> rentang 2026-12-01 sampai sebelum 2027-01-01, bulan tidak valid diabaikan
function monthRange(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return undefined;
  const start = `${month}-01`;
  return { start, end: addCycle(start, 'BULANAN') };
}

async function getOwnedPayment(user, subscriptionId, id) {
  const subscription = await subscriptionService.getOwned(subscriptionId, user.id);
  const payment = await paymentRepository.findOne(id, subscription.id);
  if (!payment) throw new AppError('Catatan pembayaran tidak ditemukan', 404);
  return payment;
}

async function list(user, subscriptionId, query) {
  const subscription = await subscriptionService.getOwned(subscriptionId, user.id);
  const payments = await paymentRepository.findAllBySubscription(subscription.id, {
    q: text(query.q),
    range: monthRange(query.month),
  });
  // Total selalu dari seluruh pembayaran langganan, tidak terpengaruh pencarian
  const total = await paymentRepository.sumBySubscription(subscription.id);
  return { total, payments };
}

const detail = (user, subscriptionId, id) => getOwnedPayment(user, subscriptionId, id);

async function create(user, subscriptionId, data) {
  const subscription = await subscriptionService.getOwned(subscriptionId, user.id);
  return paymentRepository.create({ ...data, subscription_id: subscription.id });
}

async function update(user, subscriptionId, id, data) {
  const payment = await getOwnedPayment(user, subscriptionId, id);
  return paymentRepository.update(payment, data);
}

async function remove(user, subscriptionId, id) {
  const payment = await getOwnedPayment(user, subscriptionId, id);
  await paymentRepository.remove(payment);
}

module.exports = { list, detail, create, update, remove };
