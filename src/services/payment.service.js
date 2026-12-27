const AppError = require('../utils/AppError');
const { text } = require('../utils/query');
const { addCycle } = require('../utils/date');
const paymentRepository = require('../repositories/payment.repository');
const subscriptionService = require('./subscription.service');
const storageService = require('./storage.service');

const PROOF_URL_SECONDS = 300; // link bukti berlaku 5 menit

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
  await removeFile(payment.proof_file_name);
}

// File lama yang gagal dihapus tidak membatalkan proses utama (sudah dicatat di log)
async function removeFile(path) {
  if (path) await storageService.remove(path).catch(() => {});
}

// File disimpan di Supabase Storage, database hanya menyimpan lokasinya
async function uploadProof(user, subscriptionId, id, file) {
  const payment = await getOwnedPayment(user, subscriptionId, id);
  const oldPath = payment.proof_file_name;
  const path = `user-${user.id}/payment-${payment.id}-${Date.now()}.${file.extension}`;

  await storageService.upload(path, file);
  const updated = await paymentRepository.update(payment, { proof_file_name: path });
  await removeFile(oldPath);
  return updated;
}

async function getProof(user, subscriptionId, id) {
  const payment = await getOwnedPayment(user, subscriptionId, id);
  if (!payment.proof_file_name) throw new AppError('Bukti pembayaran belum diupload', 404);

  const url = await storageService.createSignedUrl(payment.proof_file_name, PROOF_URL_SECONDS);
  return { url, expires_in: PROOF_URL_SECONDS };
}

module.exports = { list, detail, create, update, remove, uploadProof, getProof };
