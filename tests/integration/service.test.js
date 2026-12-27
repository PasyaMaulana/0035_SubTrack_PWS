const request = require('supertest');
const app = require('../../src/app');
const { DigitalService, Sequelize } = require('../../src/models');
const { mockDatabase, asAdmin, asUser } = require('../fixtures/mockDatabase');

const newService = { name: 'Vidio', category: 'STREAMING_VIDEO' };

beforeEach(mockDatabase);

describe('Integration: GET /api/v1/services', () => {
  it('USER hanya melihat layanan aktif, ADMIN melihat semua', async () => {
    const user = await request(app).get('/api/v1/services').set(asUser);
    expect(user.body.data.map((s) => s.name)).toEqual(['Netflix', 'Spotify']);

    const admin = await request(app).get('/api/v1/services').set(asAdmin);
    expect(admin.body.data).toHaveLength(3);
  });

  it('layanan nonaktif tidak bisa dibuka USER (404)', async () => {
    expect((await request(app).get('/api/v1/services/3').set(asUser)).status).toBe(404);
    expect((await request(app).get('/api/v1/services/3').set(asAdmin)).status).toBe(200);
  });
});

describe('Integration: kelola layanan (khusus ADMIN)', () => {
  it('USER ditolak (403)', async () => {
    expect((await request(app).post('/api/v1/services').set(asUser).send(newService)).status).toBe(403);
    expect((await request(app).put('/api/v1/services/1').set(asUser).send(newService)).status).toBe(403);
    expect((await request(app).delete('/api/v1/services/1').set(asUser)).status).toBe(403);
    expect(DigitalService.create).not.toHaveBeenCalled();
  });

  it('menambah layanan (201)', async () => {
    const res = await request(app).post('/api/v1/services').set(asAdmin).send(newService);
    expect(res.status).toBe(201);
    expect(DigitalService.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Vidio', created_by: 1 }));
  });

  it('menolak kategori tidak dikenal (400) dan nama kembar (409)', async () => {
    const invalid = await request(app).post('/api/v1/services').set(asAdmin).send({ name: 'Film', category: 'FILM' });
    expect(invalid.status).toBe(400);

    DigitalService.create.mockRejectedValue(new Sequelize.UniqueConstraintError({}));
    const duplicate = await request(app).post('/api/v1/services').set(asAdmin).send(newService);
    expect(duplicate.status).toBe(409);
  });

  it('menonaktifkan layanan (200)', async () => {
    const res = await request(app).put('/api/v1/services/1').set(asAdmin).send({ is_active: false });
    expect(res.status).toBe(200);
    expect(res.body.data.is_active).toBe(false);
  });

  it('layanan yang masih dipakai tidak bisa dihapus (409)', async () => {
    const res = await request(app).delete('/api/v1/services/1').set(asAdmin);
    expect(res.status).toBe(409);
    expect(res.body.message).toContain('2 langganan dan 1 grup');
    expect(DigitalService.prototype.destroy).not.toHaveBeenCalled();
  });

  it('layanan yang tidak dipakai bisa dihapus (200)', async () => {
    const res = await request(app).delete('/api/v1/services/3').set(asAdmin);
    expect(res.status).toBe(200);
    expect(DigitalService.prototype.destroy).toHaveBeenCalledTimes(1);
  });
});
