const AppError = require('../utils/AppError');
const { text, oneOf } = require('../utils/query');
const { addCycle, today } = require('../utils/date');
const subscriptionRepository = require('../repositories/subscription.repository');
const serviceRepository = require('../repositories/digitalService.repository');
const { STATUSES } = require('../validations/subscription.validation');

const list = (user, query) =>
  subscriptionRepository.findAllByUser(user.id, { status: oneOf(query.status, STATUSES), q: text(query.q) });

// Dipakai juga oleh fitur pembayaran untuk memastikan langganan milik user
async function getOwned(id, userId) {
  const subscription = await subscriptionRepository.findOwned(id, userId);
  if (!subscription) throw new AppError('Langganan tidak ditemukan', 404);
  return subscription;
}

async function ensureActiveService(serviceId) {
  const service = await serviceRepository.findActiveById(serviceId);
  if (!service) throw new AppError('Layanan tidak ditemukan atau tidak aktif', 404);
}

// Tanggal mulai + 1 siklus, ditambah terus selama masih sebelum hari ini (WIB).
// Selalu dihitung dari start_date (siklus ke-n) supaya tanggal akhir bulan tidak bergeser,
// contoh mulai 31 Jan: 28 Feb, 31 Mar, 30 Apr (bukan 28 Mar, 28 Apr).
function nextBillingDate(startDate, cycle) {
  const hariIni = today();
  let n = 1;
  let next = addCycle(startDate, cycle, n);
  while (next < hariIni) next = addCycle(startDate, cycle, ++n);
  return next;
}

async function create(user, data) {
  await ensureActiveService(data.service_id);
  if (!data.next_billing_date) data.next_billing_date = nextBillingDate(data.start_date, data.billing_cycle);

  const created = await subscriptionRepository.create({ ...data, user_id: user.id });
  return subscriptionRepository.findOwned(created.id, user.id);
}

async function update(user, id, data) {
  const subscription = await getOwned(id, user.id);

  if (data.service_id && data.service_id !== subscription.service_id) {
    await ensureActiveService(data.service_id);
  }

  const start = data.start_date ?? subscription.start_date;
  const next = data.next_billing_date ?? subscription.next_billing_date;
  if (next < start) throw new AppError('Tanggal tagihan berikutnya tidak boleh sebelum tanggal mulai', 400);

  await subscriptionRepository.update(subscription, data);
  return subscriptionRepository.findOwned(subscription.id, user.id);
}

// Riwayat pembayaran ikut terhapus (CASCADE)
async function remove(user, id) {
  const subscription = await getOwned(id, user.id);
  await subscriptionRepository.remove(subscription);
}

module.exports = { list, getOwned, create, update, remove };
