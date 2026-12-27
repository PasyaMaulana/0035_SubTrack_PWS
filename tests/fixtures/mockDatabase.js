const models = require('../../src/models');
const data = require('./data');
const { signAccessToken } = require('../../src/utils/token');

// Mencocokkan baris dengan where sederhana, contoh { id: 1, user_id: 2 }.
// Operator pencarian (iLike, gte) dilewati karena diuji di repositories.test.js.
const matches = (row, where = {}) =>
  Object.entries(where).every(([column, value]) => typeof value === 'object' || String(row[column]) === String(value));

// Mengganti method Sequelize satu model supaya membaca array, bukan PostgreSQL
function mockModel(Model, source, relations = []) {
  const include = relations.map(([name, as]) => ({ model: models[name], as }));
  const toInstance = (row) => Model.build(structuredClone(row), { raw: true, isNewRecord: false, include });
  const rows = source.map(toInstance);
  const filter = (options = {}) => rows.filter((row) => matches(row, options.where));

  jest.spyOn(Model, 'findAll').mockImplementation(async (options) => filter(options));
  jest.spyOn(Model, 'findOne').mockImplementation(async (options) => filter(options)[0] || null);
  jest.spyOn(Model, 'findByPk').mockImplementation(async (id) => filter({ where: { id } })[0] || null);
  jest.spyOn(Model, 'count').mockImplementation(async (options) => filter(options).length);
  jest
    .spyOn(Model, 'sum')
    .mockImplementation(async (column, options) =>
      filter({ where: options.where }).reduce((total, row) => total + row[column], 0)
    );
  jest.spyOn(Model, 'create').mockImplementation(async (values) => {
    const row = toInstance({ id: 100 + rows.length, ...values });
    rows.push(row);
    return row;
  });
}

// Dipanggil di beforeEach, jadi setiap test mulai dari data yang sama
function mockDatabase() {
  mockModel(models.User, data.users);
  mockModel(models.DigitalService, data.services);
  mockModel(models.Subscription, data.subscriptions, [['DigitalService', 'service']]);
  mockModel(models.Payment, data.payments);
  mockModel(models.SharedGroup, data.groups, [
    ['DigitalService', 'service'],
    ['GroupMember', 'members'],
  ]);
  mockModel(models.GroupMember, data.members);
  jest.spyOn(models.GroupMember, 'update').mockResolvedValue([data.members.length]);
}

// Header login untuk tiap akun, contoh: request(app).get('/api/v1/services').set(asUser)
const bearer = (user) => ({ Authorization: `Bearer ${signAccessToken(user)}` });
const [asAdmin, asUser, asOther] = data.users.map(bearer);

module.exports = { mockDatabase, asAdmin, asUser, asOther };
