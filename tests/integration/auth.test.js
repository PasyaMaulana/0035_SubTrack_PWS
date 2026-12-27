const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../../src/app');
const { User } = require('../../src/models');
const { mockDatabase, asUser } = require('../fixtures/mockDatabase');
const { passwords } = require('../fixtures/data');
const { hashToken } = require('../../src/utils/token');

const newUser = { name: 'Akun Baru', email: 'baru@subtrack.id', password: 'Rahasia123' };

beforeEach(mockDatabase);

describe('Integration: POST /api/v1/auth/register', () => {
  it('membuat akun ber-role USER walau meminta ADMIN (201)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...newUser, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('USER');
    expect(res.body.data.user).not.toHaveProperty('password_hash');
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it('menyimpan password dalam bentuk hash bcrypt', async () => {
    await request(app).post('/api/v1/auth/register').send(newUser);
    const saved = User.create.mock.calls[0][0];
    expect(saved.password_hash).toMatch(/^\$2b\$10\$/);
    expect(JSON.stringify(saved)).not.toContain(newUser.password);
  });

  it('menolak data tidak valid beserta daftar field (400)', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ name: 'A', email: 'bukan-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['name', 'email', 'password']));
    expect(User.create).not.toHaveBeenCalled();
  });

  it('menolak email yang sudah terdaftar (409)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...newUser, email: 'user@subtrack.id' });
    expect(res.status).toBe(409);
  });
});

describe('Integration: POST /api/v1/auth/login', () => {
  const login = (email, password) => request(app).post('/api/v1/auth/login').send({ email, password });

  it('berhasil untuk email dan password yang benar (200)', async () => {
    const res = await login('user@subtrack.id', passwords.user);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('user@subtrack.id');
  });

  it('password salah dan email tidak dikenal mendapat pesan yang sama (401)', async () => {
    const wrong = await login('user@subtrack.id', 'Salah1234');
    const unknown = await login('tidak.ada@subtrack.id', 'Salah1234');
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(unknown.body);
  });
});

describe('Integration: GET /api/v1/auth/me', () => {
  it('mengembalikan akun yang sedang login (200)', async () => {
    const res = await request(app).get('/api/v1/auth/me').set(asUser);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('user@subtrack.id');
  });

  it('menolak request tanpa token dan token palsu (401)', async () => {
    expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/v1/auth/me').set({ Authorization: 'Bearer palsu' })).status).toBe(401);
  });
});

describe('Integration: refresh token dan logout', () => {
  const refresh = (refreshToken) => request(app).post('/api/v1/auth/refresh').send({ refreshToken });
  let user;
  let oldToken;

  // User punya sesi aktif dari login satu menit yang lalu
  beforeEach(async () => {
    const loginTime = Math.floor(Date.now() / 1000) - 60;
    oldToken = jwt.sign({ sub: '2', iat: loginTime }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
    user = await User.findByPk(2);
    await user.update({ refresh_token_hash: hashToken(oldToken), refresh_expires_at: new Date(Date.now() + 60000) });
  });

  it('refresh token dirotasi, pemakaian ulang token lama mencabut sesi', async () => {
    const first = await refresh(oldToken);
    expect(first.status).toBe(200);
    expect(first.body.data.refreshToken).not.toBe(oldToken);

    expect((await refresh(oldToken)).status).toBe(401);
    expect(user.refresh_token_hash).toBeNull();
    expect((await refresh(first.body.data.refreshToken)).status).toBe(401);
  });

  it('refresh token kedaluwarsa atau palsu ditolak (401)', async () => {
    const expired = jwt.sign({ sub: '2' }, process.env.JWT_REFRESH_SECRET, { expiresIn: -1 });
    expect((await refresh(expired)).status).toBe(401);
    expect((await refresh('palsu')).status).toBe(401);
  });

  it('logout mencabut refresh token', async () => {
    expect((await request(app).post('/api/v1/auth/logout').set(asUser)).status).toBe(200);
    expect(user.refresh_token_hash).toBeNull();
    expect((await refresh(oldToken)).status).toBe(401);
  });
});
