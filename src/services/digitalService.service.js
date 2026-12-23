const AppError = require('../utils/AppError');
const { text, oneOf } = require('../utils/query');
const serviceRepository = require('../repositories/digitalService.repository');
const { CATEGORIES } = require('../validations/service.validation');

const isAdmin = (user) => user.role === 'ADMIN';

// User hanya melihat layanan aktif, Admin melihat semua
function list(user, query) {
  return serviceRepository.findAll({
    q: text(query.q),
    category: oneOf(query.category, CATEGORIES),
    activeOnly: !isAdmin(user),
  });
}

async function detail(user, id) {
  const service = await serviceRepository.findById(id);
  if (!service || (!isAdmin(user) && !service.is_active)) {
    throw new AppError('Layanan tidak ditemukan', 404);
  }
  return service;
}

const create = (user, data) => serviceRepository.create({ ...data, created_by: user.id });

async function update(id, data) {
  const service = await serviceRepository.findById(id);
  if (!service) throw new AppError('Layanan tidak ditemukan', 404);
  return serviceRepository.update(service, data);
}

// Ditolak (409) jika layanan masih dipakai langganan atau grup
async function remove(id) {
  const service = await serviceRepository.findById(id);
  if (!service) throw new AppError('Layanan tidak ditemukan', 404);

  const usage = await serviceRepository.countUsage(service.id);
  if (usage.subscriptions + usage.groups > 0) {
    throw new AppError(
      `Layanan masih dipakai oleh ${usage.subscriptions} langganan dan ${usage.groups} grup. Nonaktifkan layanan sebagai gantinya.`,
      409
    );
  }

  await serviceRepository.remove(service);
}

module.exports = { list, detail, create, update, remove };
