const subscriptionService = require('../services/subscription.service');
const { ok } = require('../utils/response');

// GET /api/v1/subscriptions?status=ACTIVE&q=net
async function list(req, res) {
  const subscriptions = await subscriptionService.list(req.user, req.query);
  return ok(res, 'Daftar langganan berhasil diambil', subscriptions);
}

// GET /api/v1/subscriptions/:id
async function detail(req, res) {
  const subscription = await subscriptionService.getOwned(req.params.id, req.user.id);
  return ok(res, 'Detail langganan berhasil diambil', subscription);
}

// POST /api/v1/subscriptions
async function create(req, res) {
  const subscription = await subscriptionService.create(req.user, req.body);
  return ok(res, 'Langganan berhasil ditambahkan', subscription, 201);
}

// PUT /api/v1/subscriptions/:id
async function update(req, res) {
  const subscription = await subscriptionService.update(req.user, req.params.id, req.body);
  return ok(res, 'Langganan berhasil diperbarui', subscription);
}

// DELETE /api/v1/subscriptions/:id
async function remove(req, res) {
  await subscriptionService.remove(req.user, req.params.id);
  return ok(res, 'Langganan berhasil dihapus');
}

module.exports = { list, detail, create, update, remove };
