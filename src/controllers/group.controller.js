const groupService = require('../services/group.service');
const { ok } = require('../utils/response');

// GET /api/v1/groups?q=netflix
async function list(req, res) {
  const groups = await groupService.list(req.user, req.query);
  return ok(res, 'Daftar grup berhasil diambil', groups);
}

// GET /api/v1/groups/:id
async function detail(req, res) {
  const group = await groupService.detail(req.user, req.params.id);
  return ok(res, 'Detail grup berhasil diambil', group);
}

// POST /api/v1/groups
async function create(req, res) {
  const group = await groupService.create(req.user, req.body);
  return ok(res, 'Grup berhasil dibuat', group, 201);
}

// PUT /api/v1/groups/:id
async function update(req, res) {
  const group = await groupService.update(req.user, req.params.id, req.body);
  return ok(res, 'Grup berhasil diperbarui', group);
}

// DELETE /api/v1/groups/:id
async function remove(req, res) {
  await groupService.remove(req.user, req.params.id);
  return ok(res, 'Grup berhasil dihapus');
}

// POST /api/v1/groups/:id/new-period
async function newPeriod(req, res) {
  const group = await groupService.newPeriod(req.user, req.params.id);
  return ok(res, 'Periode baru berhasil dimulai', group);
}

module.exports = { list, detail, create, update, remove, newPeriod };
