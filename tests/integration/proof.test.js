const request = require('supertest');
const app = require('../../src/app');
const { Payment } = require('../../src/models');
const { mockDatabase, asUser, asOther } = require('../fixtures/mockDatabase');

const url = '/api/v1/subscriptions/1/payments/1/proof';
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const oldPath = 'user-2/payment-1-lama.jpg';

// Supabase Storage diganti tiruan, yang diperiksa adalah request yang dikirim ke sana
beforeEach(() => {
  mockDatabase();
  fetch.mockImplementation(async (target) =>
    Response.json(
      String(target).includes('/sign/') ? { signedURL: '/object/sign/payment-proofs/bukti?token=abc' } : { Key: 'x', Id: 'y' }
    )
  );
});
const storageCalls = () => fetch.mock.calls.map(([target, options]) => `${options.method} ${new URL(target).pathname}`);
const upload = (file, name = 'bukti.png', headers = asUser) => request(app).post(url).set(headers).attach('proof', file, name);

describe('Integration: upload bukti pembayaran', () => {
  it('menyimpan file ke bucket dan lokasinya ke database (200)', async () => {
    const res = await upload(png, '../../nama aneh.png');
    expect(res.status).toBe(200);

    const path = res.body.data.proof_file_name;
    expect(path).toMatch(/^user-2\/payment-1-\d+\.png$/); // nama dari user tidak dipakai
    expect(storageCalls()).toEqual([`POST /storage/v1/object/payment-proofs/${path}`]);
  });

  it('upload ulang menghapus file lama', async () => {
    await (await Payment.findByPk(1)).update({ proof_file_name: oldPath });
    expect((await upload(Buffer.from('%PDF-1.7'), 'bukti.pdf')).body.data.proof_file_name).toMatch(/\.pdf$/);
    expect(storageCalls()[1]).toBe('DELETE /storage/v1/object/payment-proofs');
    expect(fetch.mock.calls[1][1].body).toContain(oldPath);
  });

  it('menolak file palsu, terlalu besar, dan kosong (400)', async () => {
    const fake = await upload(Buffer.from('MZ program'), 'virus.png');
    expect(fake.status).toBe(400);
    expect(fake.body.message).toContain('JPG, PNG, atau PDF');

    const big = await upload(Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)]));
    expect(big.status).toBe(400);
    expect(big.body.message).toContain('maksimal 2 MB');

    expect((await request(app).post(url).set(asUser)).status).toBe(400);
    expect((await request(app).post(url).set(asUser).attach('salah', png, 'bukti.png')).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('pembayaran milik orang lain (404)', async () => {
    expect((await upload(png, 'bukti.png', asOther)).status).toBe(404);
    expect((await request(app).get(url).set(asOther)).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('Supabase gagal (503) dan database tidak berubah', async () => {
    fetch.mockImplementation(async () => Response.json({ message: 'Bucket not found' }, { status: 400 }));
    const res = await upload(png);
    expect(res.status).toBe(503);
    expect(JSON.stringify(res.body)).not.toContain('Bucket');
    expect((await Payment.findByPk(1)).proof_file_name).toBeFalsy();
  });
});

describe('Integration: lihat dan hapus bukti pembayaran', () => {
  it('belum ada bukti (404)', async () => {
    expect((await request(app).get(url).set(asUser)).status).toBe(404);
  });

  it('mengembalikan link sementara 5 menit (200)', async () => {
    await (await Payment.findByPk(1)).update({ proof_file_name: oldPath });
    const res = await request(app).get(url).set(asUser);
    expect(res.status).toBe(200);
    expect(res.body.data.url).toContain('https://storage-test.supabase.co/storage/v1/object/sign/');
    expect(res.body.data.expires_in).toBe(300);
    expect(JSON.parse(fetch.mock.calls[0][1].body).expiresIn).toBe(300);
  });

  it('lokasi file tidak bisa diisi sendiri lewat body', async () => {
    const res = await request(app)
      .put('/api/v1/subscriptions/1/payments/1')
      .set(asUser)
      .send({ note: 'Lunas', proof_file_name: 'user-3/payment-9.jpg' });
    expect(res.status).toBe(200);
    expect(res.body.data.proof_file_name).toBeFalsy();
  });

  it('menghapus pembayaran ikut menghapus file', async () => {
    await (await Payment.findByPk(1)).update({ proof_file_name: oldPath });
    expect((await request(app).delete('/api/v1/subscriptions/1/payments/1').set(asUser)).status).toBe(200);
    expect(storageCalls()).toEqual(['DELETE /storage/v1/object/payment-proofs']);
  });
});
