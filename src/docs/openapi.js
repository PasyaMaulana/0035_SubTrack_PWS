const schemas = require('./schemas');
const { CATEGORIES } = require('../validations/service.validation');
const { STATUSES } = require('../validations/subscription.validation');
const { DUES_STATUSES } = require('../validations/member.validation');

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const listOf = (name) => ({ type: 'array', items: ref(name) });

// Semua response sukses memakai format { success, message, data }
const success = (description, data) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: description },
          data: data ?? { nullable: true, example: null },
        },
      },
    },
  },
});

const ERRORS = {
  400: 'Data, format JSON, atau ID tidak valid',
  401: 'Belum login, token tidak valid, atau token kedaluwarsa',
  403: 'Role tidak memiliki akses',
  404: 'Data tidak ditemukan',
  409: 'Bentrok dengan data yang sudah ada',
  500: 'Kesalahan pada server',
};
const errorResponse = (status) => ({
  description: ERRORS[status],
  content: { 'application/json': { schema: ref('Error') } },
});

const pathId = (name) => ({ name, in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, example: 1 });
const query = (name, description, schema = { type: 'string' }) => ({ name, in: 'query', required: false, description, schema });

// Membuat satu operasi: ok = [status, pesan, data], errors = daftar status error
function op(tag, summary, { body, params, ok, errors = [], isPublic = false }) {
  const statuses = [...new Set([...errors, ...(isPublic ? [] : [401]), 500])].sort();
  const operation = {
    tags: [tag],
    summary,
    responses: { [ok[0]]: success(ok[1], ok[2]) },
  };
  for (const status of statuses) operation.responses[status] = errorResponse(status);
  if (params) operation.parameters = params;
  if (body) operation.requestBody = { required: true, content: { 'application/json': { schema: ref(body) } } };
  if (isPublic) operation.security = [];
  return operation;
}

const AUTH = 'Autentikasi';
const SERVICE = 'Katalog Layanan';
const SUB = 'Langganan';
const PAY = 'Pembayaran';
const GROUP = 'Grup Patungan';
const MEMBER = 'Anggota Grup';
const session = { allOf: [{ type: 'object', properties: { user: ref('User') } }, ref('Tokens')] };

const paths = {
  '/health': {
    get: op('Umum', 'Cek server dan database', {
      isPublic: true,
      ok: [200, 'Server dan database berjalan', { type: 'object', properties: { database: { type: 'string' } } }],
    }),
  },

  '/auth/register': {
    post: op(AUTH, 'Daftar akun baru (role USER)', { isPublic: true, body: 'RegisterRequest', ok: [201, 'Registrasi berhasil', session], errors: [400, 409] }),
  },
  '/auth/login': {
    post: op(AUTH, 'Login', { isPublic: true, body: 'LoginRequest', ok: [200, 'Login berhasil', session], errors: [400, 401] }),
  },
  '/auth/refresh': {
    post: op(AUTH, 'Tukar refresh token dengan token baru', { isPublic: true, body: 'RefreshRequest', ok: [200, 'Token berhasil diperbarui', ref('Tokens')], errors: [400, 401] }),
  },
  '/auth/logout': { post: op(AUTH, 'Logout dan cabut refresh token', { ok: [200, 'Logout berhasil'] }) },
  '/auth/me': { get: op(AUTH, 'Data akun yang sedang login', { ok: [200, 'Data akun berhasil diambil', ref('User')] }) },

  '/services': {
    get: op(SERVICE, 'Daftar dan cari layanan', {
      params: [query('q', 'Cari nama layanan'), query('category', 'Filter kategori', { type: 'string', enum: CATEGORIES })],
      ok: [200, 'Daftar layanan berhasil diambil', listOf('Service')],
    }),
    post: op(SERVICE, 'Tambah layanan (Admin)', { body: 'ServiceCreate', ok: [201, 'Layanan berhasil ditambahkan', ref('Service')], errors: [400, 403, 409] }),
  },
  '/services/{id}': {
    get: op(SERVICE, 'Detail layanan', { params: [pathId('id')], ok: [200, 'Detail layanan berhasil diambil', ref('Service')], errors: [400, 404] }),
    put: op(SERVICE, 'Ubah layanan (Admin)', { params: [pathId('id')], body: 'ServiceUpdate', ok: [200, 'Layanan berhasil diperbarui', ref('Service')], errors: [400, 403, 404, 409] }),
    delete: op(SERVICE, 'Hapus layanan yang tidak dipakai (Admin)', { params: [pathId('id')], ok: [200, 'Layanan berhasil dihapus'], errors: [400, 403, 404, 409] }),
  },

  '/subscriptions': {
    get: op(SUB, 'Daftar dan cari langganan milik sendiri', {
      params: [query('q', 'Cari nama layanan'), query('status', 'Filter status', { type: 'string', enum: STATUSES })],
      ok: [200, 'Daftar langganan berhasil diambil', listOf('Subscription')],
    }),
    post: op(SUB, 'Tambah langganan', { body: 'SubscriptionCreate', ok: [201, 'Langganan berhasil ditambahkan', ref('Subscription')], errors: [400, 404] }),
  },
  '/subscriptions/{id}': {
    get: op(SUB, 'Detail langganan', { params: [pathId('id')], ok: [200, 'Detail langganan berhasil diambil', ref('Subscription')], errors: [400, 404] }),
    put: op(SUB, 'Ubah langganan', { params: [pathId('id')], body: 'SubscriptionUpdate', ok: [200, 'Langganan berhasil diperbarui', ref('Subscription')], errors: [400, 404] }),
    delete: op(SUB, 'Hapus langganan beserta riwayat pembayarannya', { params: [pathId('id')], ok: [200, 'Langganan berhasil dihapus'], errors: [400, 404] }),
  },

  '/subscriptions/{subscriptionId}/payments': {
    get: op(PAY, 'Riwayat dan cari pembayaran', {
      params: [pathId('subscriptionId'), query('q', 'Cari metode atau catatan'), query('month', 'Filter bulan, format YYYY-MM')],
      ok: [200, 'Riwayat pembayaran berhasil diambil', ref('PaymentHistory')],
      errors: [400, 404],
    }),
    post: op(PAY, 'Catat pembayaran', { params: [pathId('subscriptionId')], body: 'PaymentCreate', ok: [201, 'Pembayaran berhasil dicatat', ref('Payment')], errors: [400, 404] }),
  },
  '/subscriptions/{subscriptionId}/payments/{id}': {
    get: op(PAY, 'Detail pembayaran', { params: [pathId('subscriptionId'), pathId('id')], ok: [200, 'Detail pembayaran berhasil diambil', ref('Payment')], errors: [400, 404] }),
    put: op(PAY, 'Ubah pembayaran', { params: [pathId('subscriptionId'), pathId('id')], body: 'PaymentUpdate', ok: [200, 'Catatan pembayaran berhasil diperbarui', ref('Payment')], errors: [400, 404] }),
    delete: op(PAY, 'Hapus pembayaran', { params: [pathId('subscriptionId'), pathId('id')], ok: [200, 'Catatan pembayaran berhasil dihapus'], errors: [400, 404] }),
  },

  '/groups': {
    get: op(GROUP, 'Daftar dan cari grup milik sendiri', { params: [query('q', 'Cari nama grup atau layanan')], ok: [200, 'Daftar grup berhasil diambil', listOf('Group')] }),
    post: op(GROUP, 'Buat grup', { body: 'GroupCreate', ok: [201, 'Grup berhasil dibuat', ref('Group')], errors: [400, 404] }),
  },
  '/groups/{id}': {
    get: op(GROUP, 'Detail grup dan ringkasan iuran', { params: [pathId('id')], ok: [200, 'Detail grup berhasil diambil', ref('Group')], errors: [400, 404] }),
    put: op(GROUP, 'Ubah grup', { params: [pathId('id')], body: 'GroupUpdate', ok: [200, 'Grup berhasil diperbarui', ref('Group')], errors: [400, 404] }),
    delete: op(GROUP, 'Hapus grup beserta anggotanya', { params: [pathId('id')], ok: [200, 'Grup berhasil dihapus'], errors: [400, 404] }),
  },
  '/groups/{id}/new-period': {
    post: op(GROUP, 'Mulai periode iuran baru', { params: [pathId('id')], ok: [200, 'Periode baru berhasil dimulai', ref('Group')], errors: [400, 404] }),
  },

  '/groups/{groupId}/members': {
    get: op(MEMBER, 'Daftar dan cari anggota', {
      params: [pathId('groupId'), query('q', 'Cari nama anggota'), query('status', 'Filter status iuran', { type: 'string', enum: DUES_STATUSES })],
      ok: [200, 'Daftar anggota berhasil diambil', listOf('Member')],
      errors: [400, 404],
    }),
    post: op(MEMBER, 'Tambah anggota', { params: [pathId('groupId')], body: 'MemberCreate', ok: [201, 'Anggota berhasil ditambahkan', ref('Member')], errors: [400, 404, 409] }),
  },
  '/groups/{groupId}/members/{id}': {
    get: op(MEMBER, 'Detail anggota', { params: [pathId('groupId'), pathId('id')], ok: [200, 'Detail anggota berhasil diambil', ref('Member')], errors: [400, 404] }),
    put: op(MEMBER, 'Ubah anggota atau status iuran', { params: [pathId('groupId'), pathId('id')], body: 'MemberUpdate', ok: [200, 'Data anggota berhasil diperbarui', ref('Member')], errors: [400, 404] }),
    delete: op(MEMBER, 'Hapus anggota', { params: [pathId('groupId'), pathId('id')], ok: [200, 'Anggota berhasil dihapus'], errors: [400, 404] }),
  },

  '/dashboard': {
    get: op('Dashboard', 'Ringkasan sesuai role', {
      params: [query('days', 'Rentang tagihan terdekat untuk USER (1 sampai 60 hari)', { type: 'integer', minimum: 1, maximum: 60, default: 14 })],
      ok: [200, 'Data dashboard berhasil diambil', { oneOf: [ref('UserDashboard'), ref('AdminDashboard')] }],
    }),
  },
};

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'SubTrack API',
    version: '1.0.0',
    description:
      'REST API pencatat langganan digital dan pengelola patungan. Cara mencoba: jalankan POST /auth/login, salin accessToken, klik Authorize, lalu tempel tokennya.',
  },
  servers: [{ url: '/api/v1' }],
  security: [{ bearerAuth: [] }],
  tags: ['Umum', AUTH, SERVICE, SUB, PAY, GROUP, MEMBER, 'Dashboard'].map((name) => ({ name })),
  paths,
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas,
  },
};
