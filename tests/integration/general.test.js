const request = require('supertest');
const app = require('../../src/app');
const { sequelize, Subscription } = require('../../src/models');
const { mockDatabase, asAdmin, asUser } = require('../fixtures/mockDatabase');
const openapi = require('../../src/docs/openapi.json');

beforeEach(mockDatabase);

describe('Integration: health check dan error', () => {
  it('health check berhasil saat database terhubung (200)', async () => {
    jest.spyOn(sequelize, 'authenticate').mockResolvedValue();
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('health check saat database mati tidak membocorkan detail error (500)', async () => {
    jest.spyOn(sequelize, 'authenticate').mockRejectedValue(new Error('connect ECONNREFUSED 10.0.0.5:5432'));
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Database tidak terhubung' });
  });

  it('query gagal menjadi 500 tanpa membocorkan detail error', async () => {
    Subscription.findAll.mockRejectedValue(new Error('password authentication failed'));
    const res = await request(app).get('/api/v1/subscriptions').set(asUser);
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Terjadi kesalahan pada server' });
  });

  it('endpoint yang tidak ada (404)', async () => {
    const res = await request(app).get('/api/v1/tidak-ada');
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Endpoint tidak ditemukan');
  });

  it('JSON rusak (400)', async () => {
    const res = await request(app).post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{rusak');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Format JSON tidak valid');
  });

  it.each([
    '/services/abc',
    '/services/0',
    '/services/-1',
    '/subscriptions/1.5',
    '/subscriptions/1/payments/abc',
    '/groups/abc/members',
  ])('ID tidak valid pada %s (400)', async (path) => {
    const res = await request(app).get(`/api/v1${path}`).set(asUser);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('ID tidak valid');
  });
});

describe('Integration: dashboard', () => {
  it('USER mendapat ringkasan datanya sendiri', async () => {
    const res = await request(app).get('/api/v1/dashboard').set(asUser);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      role: 'USER',
      subscriptions: { total: 3, active: 2, paused: 1 },
      spending: { monthly_estimate: 196000 }, // 186000 + 120000 / 12, langganan PAUSED tidak dihitung
      groups: { total: 1, unpaid_members: 1, outstanding_dues: 62000 },
    });
  });

  it('ADMIN mendapat statistik sistem', async () => {
    Subscription.findAll.mockResolvedValue([]); // layanan terpopuler
    const res = await request(app).get('/api/v1/dashboard').set(asAdmin);
    expect(res.body.data).toMatchObject({
      role: 'ADMIN',
      totals: { users: 2, services: 3, active_services: 2, subscriptions: 4 },
    });
  });
});

describe('Integration: halaman web', () => {
  it.each(['/', '/dashboard', '/langganan', '/langganan/1', '/patungan/1', '/katalog'])('%s menampilkan web (200)', async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>SubTrack</title>');
  });

  it('alamat lain tetap 404', async () => {
    expect((await request(app).get('/tidak-ada')).status).toBe(404);
    expect((await request(app).get('/langganan/abc')).status).toBe(404);
  });
});

describe('Integration: dokumentasi Swagger', () => {
  it('halaman dan dokumen OpenAPI bisa dibuka', async () => {
    const page = await request(app).get('/api-docs');
    expect(page.status).toBe(200);
    expect(page.text).toContain('SwaggerUIBundle');

    const json = await request(app).get('/api-docs/openapi.json');
    expect(json.body.openapi).toBe('3.0.3');
  });

  const operations = Object.entries(openapi.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => [method, path, operation])
  );
  const protectedOperations = operations.filter(([, , operation]) => !operation.security);

  it.each(protectedOperations)('%s %s ada dan wajib login (401)', async (method, path) => {
    const res = await request(app)[method](`/api/v1${path.replace(/{\w+}/g, '1')}`);
    expect(res.status).toBe(401);
  });
});
