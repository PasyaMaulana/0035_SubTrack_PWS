const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { fail } = require('../utils/response');

const MINUTE = 60 * 1000;

const createLimiter = (message, options) =>
  rateLimit({
    standardHeaders: 'draft-7', // header RateLimit dan Retry-After
    legacyHeaders: false,
    skip: () => process.env.RATE_LIMIT === 'off', // hanya dimatikan saat test otomatis
    handler: (req, res) => fail(res, message, 429),
    ...options,
  });

// Semua endpoint API: 100 request per menit per IP
const apiLimiter = createLimiter('Terlalu banyak request, coba lagi sebentar', { windowMs: MINUTE, limit: 100 });

// Login: 10 percobaan GAGAL per 15 menit per IP, untuk mencegah tebak password
const loginLimiter = createLimiter('Terlalu banyak percobaan login, coba lagi dalam beberapa menit', {
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
});

// Chatbot: 10 pesan per menit per akun, untuk menjaga kuota Gemini
const chatLimiter = createLimiter('Terlalu banyak pesan, tunggu sebentar sebelum bertanya lagi', {
  windowMs: MINUTE,
  limit: 10,
  keyGenerator: (req) => (req.user ? `user-${req.user.id}` : ipKeyGenerator(req.ip)),
});

module.exports = { apiLimiter, loginLimiter, chatLimiter };
