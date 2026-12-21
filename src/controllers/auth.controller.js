const authService = require('../services/auth.service');
const { ok } = require('../utils/response');

async function register(req, res) {
  const data = await authService.register(req.body);
  return ok(res, 'Registrasi berhasil', data, 201);
}

async function login(req, res) {
  const data = await authService.login(req.body);
  return ok(res, 'Login berhasil', data);
}

async function refresh(req, res) {
  const tokens = await authService.refresh(req.body.refreshToken);
  return ok(res, 'Token berhasil diperbarui', tokens);
}

async function logout(req, res) {
  await authService.logout(req.user);
  return ok(res, 'Logout berhasil');
}

async function me(req, res) {
  return ok(res, 'Data akun berhasil diambil', req.user);
}

module.exports = { register, login, refresh, logout, me };