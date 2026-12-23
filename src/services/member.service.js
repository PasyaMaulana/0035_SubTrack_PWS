const AppError = require('../utils/AppError');
const { text, oneOf } = require('../utils/query');
const { today } = require('../utils/date');
const memberRepository = require('../repositories/member.repository');
const groupService = require('./group.service');
const { DUES_STATUSES } = require('../validations/member.validation');

// Menyelaraskan tanggal bayar dengan status iuran
function syncPaidAt(data, current = {}) {
  const status = data.dues_status ?? current.dues_status ?? 'BELUM_LUNAS';
  if (status === 'BELUM_LUNAS') data.paid_at = null;
  if (status === 'LUNAS' && !(data.paid_at ?? current.paid_at)) data.paid_at = today();
  return data;
}

async function getOwnedMember(user, groupId, id) {
  const group = await groupService.getOwnedPlain(groupId, user.id);
  const member = await memberRepository.findOne(id, group.id);
  if (!member) throw new AppError('Anggota tidak ditemukan', 404);
  return member;
}

async function list(user, groupId, query) {
  const group = await groupService.getOwnedPlain(groupId, user.id);
  return memberRepository.findAllByGroup(group.id, {
    q: text(query.q),
    status: oneOf(query.status, DUES_STATUSES),
  });
}

const detail = (user, groupId, id) => getOwnedMember(user, groupId, id);

async function create(user, groupId, body) {
  const group = await groupService.getOwnedPlain(groupId, user.id);

  const count = await memberRepository.countByGroup(group.id);
  if (count >= group.max_members) {
    throw new AppError(`Grup sudah penuh (maksimal ${group.max_members} anggota)`, 409);
  }

  const data = syncPaidAt({ ...body });
  // Jika iuran tidak diisi, pakai pembagian rata total biaya
  if (!data.share_amount) data.share_amount = Math.ceil(group.total_cost / group.max_members);

  return memberRepository.create({ ...data, group_id: group.id });
}

// Termasuk menandai LUNAS / BELUM_LUNAS
async function update(user, groupId, id, body) {
  const member = await getOwnedMember(user, groupId, id);
  return memberRepository.update(member, syncPaidAt({ ...body }, member));
}

async function remove(user, groupId, id) {
  const member = await getOwnedMember(user, groupId, id);
  await memberRepository.remove(member);
}

module.exports = { list, detail, create, update, remove };
