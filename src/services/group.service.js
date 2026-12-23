const AppError = require('../utils/AppError');
const { text } = require('../utils/query');
const groupRepository = require('../repositories/group.repository');
const memberRepository = require('../repositories/member.repository');
const serviceRepository = require('../repositories/digitalService.repository');
const subscriptionRepository = require('../repositories/subscription.repository');

// Ringkasan iuran yang dihitung dari data anggota
function withSummary(group) {
  const { members = [], ...data } = group.toJSON();
  const paid = members.filter((m) => m.dues_status === 'LUNAS');
  const collected = paid.reduce((sum, m) => sum + m.share_amount, 0);
  return {
    ...data,
    summary: {
      member_count: members.length,
      paid_count: paid.length,
      suggested_share: Math.ceil(data.total_cost / data.max_members),
      collected,
      remaining: Math.max(data.total_cost - collected, 0),
    },
  };
}

async function getOwned(id, userId) {
  const group = await groupRepository.findOwned(id, userId);
  if (!group) throw new AppError('Grup tidak ditemukan', 404);
  return group;
}

// Dipakai fitur anggota untuk memastikan grup milik user (tanpa memuat relasi)
async function getOwnedPlain(id, userId) {
  const group = await groupRepository.findOwnedPlain(id, userId);
  if (!group) throw new AppError('Grup tidak ditemukan', 404);
  return group;
}

// Layanan harus aktif dan langganan (jika diisi) harus milik user sendiri
async function checkRelations(data, userId) {
  if (data.service_id) {
    const service = await serviceRepository.findActiveById(data.service_id);
    if (!service) throw new AppError('Layanan tidak ditemukan atau tidak aktif', 404);
  }
  if (data.subscription_id) {
    const subscription = await subscriptionRepository.findOwned(data.subscription_id, userId);
    if (!subscription) throw new AppError('Langganan tidak ditemukan', 404);
  }
}

async function list(user, query) {
  const groups = await groupRepository.findAllByOwner(user.id, { q: text(query.q) });
  return groups.map(withSummary);
}

async function detail(user, id) {
  return withSummary(await getOwned(id, user.id));
}

async function create(user, data) {
  await checkRelations(data, user.id);
  const created = await groupRepository.create({ ...data, owner_id: user.id });
  return withSummary(await getOwned(created.id, user.id));
}

async function update(user, id, data) {
  const group = await getOwned(id, user.id);
  await checkRelations(data, user.id);

  if (data.max_members && data.max_members < group.members.length) {
    throw new AppError(`Batas anggota tidak boleh kurang dari jumlah anggota saat ini (${group.members.length})`, 400);
  }

  await groupRepository.update(group, data);
  return withSummary(await getOwned(group.id, user.id));
}

// Semua anggota ikut terhapus (CASCADE)
async function remove(user, id) {
  const group = await getOwned(id, user.id);
  await groupRepository.remove(group);
}

// Mulai periode iuran baru: semua anggota kembali BELUM_LUNAS
async function newPeriod(user, id) {
  const group = await getOwned(id, user.id);
  await memberRepository.resetDues(group.id);
  return withSummary(await getOwned(group.id, user.id));
}

module.exports = { list, detail, create, update, remove, newPeriod, getOwnedPlain };
