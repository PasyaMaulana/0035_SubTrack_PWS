const dashboardService = require('../services/dashboard.service');
const { ok } = require('../utils/response');

// GET /api/v1/dashboard?days=14 -> isi menyesuaikan role
async function getDashboard(req, res) {
  const data = await dashboardService.getDashboard(req.user, req.query);
  return ok(res, 'Data dashboard berhasil diambil', data);
}

module.exports = { getDashboard };
