const request = require('supertest');
const app = require('../../src/app');
const { SharedGroup, GroupMember } = require('../../src/models');
const { mockDatabase, asUser, asOther } = require('../fixtures/mockDatabase');
const { today } = require('../../src/utils/date');

const newGroup = { service_id: 1, name: 'Grup Uji', total_cost: 100000, billing_cycle: 'BULANAN', due_day: 5, max_members: 2 };

beforeEach(mockDatabase);

describe('Integration: /api/v1/groups', () => {
  it('menampilkan grup beserta ringkasan iuran (200)', async () => {
    const res = await request(app).get('/api/v1/groups/1').set(asUser);
    expect(res.status).toBe(200);
    expect(res.body.data.summary).toEqual({
      member_count: 2,
      paid_count: 1,
      suggested_share: 62000,
      collected: 62000,
      remaining: 124000,
    });
  });

  it('grup milik orang lain tidak bisa diakses (404)', async () => {
    expect((await request(app).get('/api/v1/groups').set(asOther)).body.data).toEqual([]);
    expect((await request(app).get('/api/v1/groups/1').set(asOther)).status).toBe(404);
    expect((await request(app).get('/api/v1/groups/1/members').set(asOther)).status).toBe(404);
    expect((await request(app).post('/api/v1/groups/1/new-period').set(asOther)).status).toBe(404);
    expect(GroupMember.update).not.toHaveBeenCalled();
  });

  it('membuat grup dengan pemilik dari akun yang login (201)', async () => {
    const res = await request(app).post('/api/v1/groups').set(asUser).send(newGroup);
    expect(res.status).toBe(201);
    expect(SharedGroup.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Grup Uji', owner_id: 2 }));
  });

  it('tidak bisa menautkan langganan milik orang lain (404)', async () => {
    const res = await request(app)
      .post('/api/v1/groups')
      .set(asUser)
      .send({ ...newGroup, subscription_id: 4 });
    expect(res.status).toBe(404);
    expect(SharedGroup.create).not.toHaveBeenCalled();
  });

  it('batas anggota tidak boleh kurang dari jumlah anggota (400)', async () => {
    // Batas minimal di validasi adalah 2, jadi grup dibuat berisi 3 anggota
    const group = await SharedGroup.findByPk(1);
    group.members.push(group.members[0]);
    const res = await request(app).put('/api/v1/groups/1').set(asUser).send({ max_members: 2 });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('jumlah anggota saat ini (3)');
  });

  it('periode baru mengembalikan semua anggota grup ke BELUM_LUNAS (200)', async () => {
    expect((await request(app).post('/api/v1/groups/1/new-period').set(asUser)).status).toBe(200);
    expect(GroupMember.update).toHaveBeenCalledWith({ dues_status: 'BELUM_LUNAS', paid_at: null }, { where: { group_id: 1 } });
  });

  it('menghapus grup (200)', async () => {
    expect((await request(app).delete('/api/v1/groups/1').set(asUser)).status).toBe(200);
    expect(SharedGroup.prototype.destroy).toHaveBeenCalledTimes(1);
  });
});

describe('Integration: /api/v1/groups/:id/members', () => {
  const url = '/api/v1/groups/1/members';
  const addMember = (member_name) => request(app).post(url).set(asUser).send({ member_name });

  it('iuran anggota baru dibagi rata otomatis (201)', async () => {
    const res = await addMember('Nadia');
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ member_name: 'Nadia', share_amount: 62000 });
  });

  it('grup penuh menolak anggota baru (409)', async () => {
    await addMember('Nadia'); // anggota ke-3 dari maksimal 3
    const res = await addMember('Salsa');
    expect(res.status).toBe(409);
    expect(res.body.message).toContain('penuh');
  });

  it('tanggal bayar terisi saat LUNAS dan kosong saat BELUM_LUNAS', async () => {
    const paid = await request(app).put(`${url}/2`).set(asUser).send({ dues_status: 'LUNAS' });
    expect(paid.body.data).toMatchObject({ dues_status: 'LUNAS', paid_at: today() });

    const unpaid = await request(app).put(`${url}/1`).set(asUser).send({ dues_status: 'BELUM_LUNAS' });
    expect(unpaid.body.data.paid_at).toBeNull();
  });

  it('menghapus anggota (200) dan anggota yang tidak ada (404)', async () => {
    expect((await request(app).delete(`${url}/1`).set(asUser)).status).toBe(200);
    expect((await request(app).delete(`${url}/99`).set(asUser)).status).toBe(404);
  });
});
