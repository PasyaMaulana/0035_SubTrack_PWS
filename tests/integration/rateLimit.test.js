const request = require('supertest');
const app = require('../../src/app');
const { mockDatabase, asUser } = require('../fixtures/mockDatabase');
const { passwords } = require('../fixtures/data');

beforeAll(() => {
  process.env.RATE_LIMIT = 'on';
});
beforeEach(mockDatabase);

describe('Integration: rate limiting', () => {
  const login = (password) => request(app).post('/api/v1/auth/login').send({ email: 'user@subtrack.id', password });

  it('chat dibatasi 10 pesan per menit per akun (429)', async () => {
    // Body kosong berhenti di validasi (400), jadi Gemini tidak dipanggil
    const statuses = [];
    for (let i = 0; i < 11; i++) statuses.push((await request(app).post('/api/v1/chat').set(asUser).send({})).status);
    expect(statuses).toEqual([...Array(10).fill(400), 429]);
  });

  it('login dibatasi setelah 10 kali gagal, login berhasil tidak dihitung', async () => {
    for (let i = 0; i < 3; i++) expect((await login(passwords.user)).status).toBe(200);
    for (let i = 0; i < 10; i++) expect((await login('Salah1234')).status).toBe(401);

    const blocked = await login(passwords.user); // password benar pun ditolak selama masa tunggu
    expect(blocked.status).toBe(429);
    expect(blocked.body.success).toBe(false);
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('seluruh API dibatasi 100 request per menit per IP', async () => {
    const statuses = [];
    for (let i = 0; i < 100; i++) statuses.push((await request(app).get('/api/v1/tidak-ada')).status);
    expect(statuses).toContain(404);
    expect(statuses.at(-1)).toBe(429);
  });
});
