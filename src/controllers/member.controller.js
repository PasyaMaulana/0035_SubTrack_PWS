const memberService = require('../services/member.service');
const { ok } = require('../utils/response');

// GET /api/v1/groups/:groupId/members?q=rafi&status=LUNAS
async function list(req, res) {
  const members = await memberService.list(req.user, req.params.groupId, req.query);
  return ok(res, 'Daftar anggota berhasil diambil', members);
}

// GET /api/v1/groups/:groupId/members/:id
async function detail(req, res) {
  const member = await memberService.detail(req.user, req.params.groupId, req.params.id);
  return ok(res, 'Detail anggota berhasil diambil', member);
}

// POST /api/v1/groups/:groupId/members
async function create(req, res) {
  const member = await memberService.create(req.user, req.params.groupId, req.body);
  return ok(res, 'Anggota berhasil ditambahkan', member, 201);
}

// PUT /api/v1/groups/:groupId/members/:id
async function update(req, res) {
  const member = await memberService.update(req.user, req.params.groupId, req.params.id, req.body);
  return ok(res, 'Data anggota berhasil diperbarui', member);
}

// DELETE /api/v1/groups/:groupId/members/:id
async function remove(req, res) {
  await memberService.remove(req.user, req.params.groupId, req.params.id);
  return ok(res, 'Anggota berhasil dihapus');
}

module.exports = { list, detail, create, update, remove };
