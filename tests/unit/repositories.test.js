const { Op } = require('sequelize');
const { Subscription, Payment, SharedGroup, GroupMember, DigitalService } = require('../../src/models');
const serviceRepository = require('../../src/repositories/digitalService.repository');
const subscriptionRepository = require('../../src/repositories/subscription.repository');
const paymentRepository = require('../../src/repositories/payment.repository');
const groupRepository = require('../../src/repositories/group.repository');
const memberRepository = require('../../src/repositories/member.repository');

// Yang diperiksa adalah syarat (where) yang dikirim ke Sequelize
const whereOf = (method) => method.mock.lastCall[0].where;

describe('Unit: repositories', () => {
  beforeEach(() => {
    for (const Model of [Subscription, Payment, SharedGroup, GroupMember, DigitalService]) {
      jest.spyOn(Model, 'findAll').mockResolvedValue([]);
      jest.spyOn(Model, 'findOne').mockResolvedValue(null);
    }
  });

  it('langganan dan grup selalu disaring berdasarkan pemilik', async () => {
    await subscriptionRepository.findOwned(5, 2);
    expect(whereOf(Subscription.findOne)).toEqual({ id: 5, user_id: 2 });
    await subscriptionRepository.findAllByUser(2, {});
    expect(whereOf(Subscription.findAll)).toEqual({ user_id: 2 });

    await groupRepository.findOwned(5, 2);
    expect(whereOf(SharedGroup.findOne)).toEqual({ id: 5, owner_id: 2 });
    await groupRepository.findAllByOwner(2, {});
    expect(whereOf(SharedGroup.findAll)).toEqual({ owner_id: 2 });
  });

  it('layanan: pencarian nama memakai iLike dan USER hanya melihat yang aktif', async () => {
    await serviceRepository.findAll({ q: 'net', category: 'MUSIK', activeOnly: true });
    expect(whereOf(DigitalService.findAll)).toEqual({ is_active: true, category: 'MUSIK', name: { [Op.iLike]: '%net%' } });
  });

  it('langganan: cari nama layanan dan filter status', async () => {
    await subscriptionRepository.findAllByUser(2, { q: 'spot', status: 'PAUSED' });
    expect(whereOf(Subscription.findAll)).toEqual({
      user_id: 2,
      status: 'PAUSED',
      '$service.name$': { [Op.iLike]: '%spot%' },
    });
  });

  it('pembayaran: cari metode atau catatan dan filter rentang tanggal', async () => {
    await paymentRepository.findAllBySubscription(1, { q: 'wallet', range: { start: '2026-02-01', end: '2026-03-01' } });
    expect(whereOf(Payment.findAll)).toEqual({
      subscription_id: 1,
      [Op.or]: [{ method: { [Op.iLike]: '%wallet%' } }, { note: { [Op.iLike]: '%wallet%' } }],
      paid_at: { [Op.gte]: '2026-02-01', [Op.lt]: '2026-03-01' },
    });
  });

  it('anggota: cari nama dan filter status iuran dalam satu grup', async () => {
    await memberRepository.findAllByGroup(1, { q: 'rafi', status: 'LUNAS' });
    expect(whereOf(GroupMember.findAll)).toEqual({ group_id: 1, dues_status: 'LUNAS', member_name: { [Op.iLike]: '%rafi%' } });
  });
});
