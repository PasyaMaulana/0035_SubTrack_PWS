const request = require('supertest');
const app = require('../../src/app');
const { Subscription, Payment } = require('../../src/models');
const { mockDatabase, asUser, asOther } = require('../fixtures/mockDatabase');
const { today } = require('../../src/utils/date');

const newSubscription = {
  service_id: 1,
  plan_name: 'Premium',
  price: 186000,
  billing_cycle: 'BULANAN',
  start_date: '2099-01-31',
};

beforeEach(mockDatabase);

describe('Integration: /api/v1/subscriptions', () => {
  const create = (body) =>
    request(app)
      .post('/api/v1/subscriptions')
      .set(asUser)
      .send({ ...newSubscription, ...body });

  it('menampilkan langganan milik sendiri saja (200)', async () => {
    const res = await request(app).get('/api/v1/subscriptions').set(asUser);
    expect(res.status).toBe(200);
    expect(res.body.data.map((s) => s.id)).toEqual([1, 2, 3]);
  });

  it('langganan milik orang lain tidak bisa dibuka, diubah, atau dihapus (404)', async () => {
    expect((await request(app).get('/api/v1/subscriptions/1').set(asOther)).status).toBe(404);
    expect((await request(app).put('/api/v1/subscriptions/1').set(asOther).send({ price: 1 })).status).toBe(404);
    expect((await request(app).delete('/api/v1/subscriptions/1').set(asOther)).status).toBe(404);
    expect(Subscription.prototype.destroy).not.toHaveBeenCalled();
  });

  it('menghitung tanggal tagihan otomatis (201)', async () => {
    const res = await create();
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ user_id: 2, next_billing_date: '2099-02-28' });
  });

  it('tanggal mulai di masa lalu menghasilkan tagihan mulai hari ini', async () => {
    const res = await create({ start_date: '2020-01-31' });
    expect(res.body.data.next_billing_date >= today()).toBe(true);
  });

  it('menolak data tidak valid (400)', async () => {
    const res = await create({ price: -5, billing_cycle: 'MINGGUAN' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field).sort()).toEqual(['billing_cycle', 'price']);
  });

  it('menolak layanan yang tidak ada atau nonaktif (404)', async () => {
    expect((await create({ service_id: 99 })).status).toBe(404);
    expect((await create({ service_id: 3 })).status).toBe(404);
    expect(Subscription.create).not.toHaveBeenCalled();
  });

  it('mengubah status (200) dan menolak tanggal tagihan sebelum tanggal mulai (400)', async () => {
    const paused = await request(app).put('/api/v1/subscriptions/1').set(asUser).send({ status: 'PAUSED' });
    expect(paused.status).toBe(200);
    expect(paused.body.data.status).toBe('PAUSED');

    const invalid = await request(app).put('/api/v1/subscriptions/1').set(asUser).send({ next_billing_date: '2025-01-01' });
    expect(invalid.status).toBe(400);
  });

  it('menghapus langganan (200)', async () => {
    expect((await request(app).delete('/api/v1/subscriptions/1').set(asUser)).status).toBe(200);
    expect(Subscription.prototype.destroy).toHaveBeenCalledTimes(1);
  });
});

describe('Integration: /api/v1/subscriptions/:id/payments', () => {
  const url = '/api/v1/subscriptions/1/payments';

  it('menampilkan riwayat dan total (200)', async () => {
    const res = await request(app).get(url).set(asUser);
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(372000);
    expect(res.body.data.payments).toHaveLength(2);
  });

  it('mencatat (201), mengubah, dan menghapus pembayaran (200)', async () => {
    const created = await request(app).post(url).set(asUser).send({ amount: 186000, paid_at: '2026-12-05' });
    expect(created.status).toBe(201);
    expect(Payment.create).toHaveBeenCalledWith(expect.objectContaining({ amount: 186000, subscription_id: 1 }));

    const updated = await request(app).put(`${url}/1`).set(asUser).send({ note: 'Lunas' });
    expect(updated.body.data.note).toBe('Lunas');
    expect((await request(app).delete(`${url}/1`).set(asUser)).status).toBe(200);
  });

  it('menolak nominal 0 (400)', async () => {
    const res = await request(app).post(url).set(asUser).send({ amount: 0, paid_at: '2026-12-05' });
    expect(res.status).toBe(400);
  });

  it('pembayaran langganan milik orang lain (404)', async () => {
    expect((await request(app).get(url).set(asOther)).status).toBe(404);
    expect((await request(app).get(`${url}/1`).set(asOther)).status).toBe(404);
  });

  it('pembayaran dari langganan yang berbeda (404)', async () => {
    expect((await request(app).get('/api/v1/subscriptions/2/payments/1').set(asUser)).status).toBe(404);
  });
});
