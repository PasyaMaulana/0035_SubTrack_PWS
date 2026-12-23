const paymentService = require('../services/payment.service');
const { ok } = require('../utils/response');

// GET /api/v1/subscriptions/:subscriptionId/payments?q=wallet&month=2026-12
async function list(req, res) {
  const data = await paymentService.list(req.user, req.params.subscriptionId, req.query);
  return ok(res, 'Riwayat pembayaran berhasil diambil', data);
}

// GET /api/v1/subscriptions/:subscriptionId/payments/:id
async function detail(req, res) {
  const payment = await paymentService.detail(req.user, req.params.subscriptionId, req.params.id);
  return ok(res, 'Detail pembayaran berhasil diambil', payment);
}

// POST /api/v1/subscriptions/:subscriptionId/payments
async function create(req, res) {
  const payment = await paymentService.create(req.user, req.params.subscriptionId, req.body);
  return ok(res, 'Pembayaran berhasil dicatat', payment, 201);
}

// PUT /api/v1/subscriptions/:subscriptionId/payments/:id
async function update(req, res) {
  const payment = await paymentService.update(req.user, req.params.subscriptionId, req.params.id, req.body);
  return ok(res, 'Catatan pembayaran berhasil diperbarui', payment);
}

// DELETE /api/v1/subscriptions/:subscriptionId/payments/:id
async function remove(req, res) {
  await paymentService.remove(req.user, req.params.subscriptionId, req.params.id);
  return ok(res, 'Catatan pembayaran berhasil dihapus');
}

module.exports = { list, detail, create, update, remove };
