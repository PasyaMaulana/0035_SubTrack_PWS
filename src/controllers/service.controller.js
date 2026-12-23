const serviceService = require('../services/digitalService.service');
const { ok } = require('../utils/response');

// GET /api/v1/services?q=net&category=MUSIK
async function list(req, res) {
  const services = await serviceService.list(req.user, req.query);
  return ok(res, 'Daftar layanan berhasil diambil', services);
}

// GET /api/v1/services/:id
async function detail(req, res) {
  const service = await serviceService.detail(req.user, req.params.id);
  return ok(res, 'Detail layanan berhasil diambil', service);
}

// POST /api/v1/services (Admin)
async function create(req, res) {
  const service = await serviceService.create(req.user, req.body);
  return ok(res, 'Layanan berhasil ditambahkan', service, 201);
}

// PUT /api/v1/services/:id (Admin)
async function update(req, res) {
  const service = await serviceService.update(req.params.id, req.body);
  return ok(res, 'Layanan berhasil diperbarui', service);
}

// DELETE /api/v1/services/:id (Admin)
async function remove(req, res) {
  await serviceService.remove(req.params.id);
  return ok(res, 'Layanan berhasil dihapus');
}

module.exports = { list, detail, create, update, remove };
