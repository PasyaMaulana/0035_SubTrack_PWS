const bcrypt = require('bcrypt');
const userRepository = require('../repositories/user.repository');
const AppError = require('../utils/AppError');
const { signAccessToken, signRefreshToken, verifyRefreshToken, hashToken } = require('../utils/token');

// Membuat pasangan token baru dan menyimpan hash Refresh Token ke database
async function issueTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const { exp } = verifyRefreshToken(refreshToken);

  await userRepository.update(user, {
    refresh_token_hash: hashToken(refreshToken),
    refresh_expires_at: new Date(exp * 1000),
  });

  return { accessToken, refreshToken };
}

// Akun baru selalu ber-role USER, role tidak bisa dipilih dari request
async function register({ name, email, password }) {
  const exists = await userRepository.findByEmail(email);
  if (exists) throw new AppError('Email sudah terdaftar', 409);

  const user = await userRepository.create({
    name,
    email,
    password_hash: await bcrypt.hash(password, 10),
    role: 'USER',
  });

  const tokens = await issueTokens(user);
  return { user, ...tokens };
}

async function login({ email, password }) {
  const user = await userRepository.findByEmail(email);
  // Pesan sengaja disamakan supaya tidak membocorkan email mana yang terdaftar
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AppError('Email atau password salah', 401);
  }

  const tokens = await issueTokens(user);
  return { user, ...tokens };
}

// Rotasi token: Refresh Token lama ditukar dengan pasangan token baru
async function refresh(refreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Refresh token tidak valid atau kedaluwarsa', 401);
  }

  const user = await userRepository.findById(payload.sub);
  if (!user || !user.refresh_token_hash) {
    throw new AppError('Sesi tidak ditemukan, silakan login ulang', 401);
  }

  // Token valid tetapi bukan yang terakhir disimpan -> kemungkinan dicuri, cabut sesi
  if (user.refresh_token_hash !== hashToken(refreshToken)) {
    await userRepository.update(user, { refresh_token_hash: null, refresh_expires_at: null });
    throw new AppError('Sesi tidak valid, silakan login ulang', 401);
  }

  if (user.refresh_expires_at < new Date()) {
    throw new AppError('Sesi berakhir, silakan login ulang', 401);
  }

  return issueTokens(user);
}

// Logout = mencabut Refresh Token di database
async function logout(user) {
  await userRepository.update(user, { refresh_token_hash: null, refresh_expires_at: null });
}

module.exports = { register, login, refresh, logout };