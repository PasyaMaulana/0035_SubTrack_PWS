/**
 * Data contoh pengganti isi tabel PostgreSQL. ID 1 = admin, ID 2 = user, ID 3 = user lain.
 */
const bcrypt = require('bcrypt');

const passwords = { admin: 'Admin123', user: 'User1234' };

const users = [
  { id: 1, name: 'Admin', email: 'admin@subtrack.id', password_hash: bcrypt.hashSync(passwords.admin, 4), role: 'ADMIN' },
  { id: 2, name: 'Pasya', email: 'user@subtrack.id', password_hash: bcrypt.hashSync(passwords.user, 4), role: 'USER' },
  { id: 3, name: 'Orang Lain', email: 'lain@subtrack.id', password_hash: '-', role: 'USER' },
];

const netflix = { id: 1, created_by: 1, name: 'Netflix', category: 'STREAMING_VIDEO', is_active: true };
const spotify = { id: 2, created_by: 1, name: 'Spotify', category: 'MUSIK', is_active: true };
const nonaktif = { id: 3, created_by: 1, name: 'Layanan Lama', category: 'LAINNYA', is_active: false };
const services = [netflix, spotify, nonaktif];

const subscriptions = [
  { id: 1, user_id: 2, service_id: 1, plan_name: 'Premium', price: 186000, billing_cycle: 'BULANAN', start_date: '2026-08-05', next_billing_date: '2099-01-05', status: 'ACTIVE', service: netflix },
  { id: 2, user_id: 2, service_id: 2, plan_name: 'Family', price: 120000, billing_cycle: 'TAHUNAN', start_date: '2026-09-12', next_billing_date: '2099-09-12', status: 'ACTIVE', service: spotify },
  { id: 3, user_id: 2, service_id: 2, plan_name: 'Mini', price: 30000, billing_cycle: 'BULANAN', start_date: '2026-06-01', next_billing_date: '2099-01-01', status: 'PAUSED', service: spotify },
  { id: 4, user_id: 3, service_id: 1, plan_name: 'Milik Orang Lain', price: 54000, billing_cycle: 'BULANAN', start_date: '2026-06-01', next_billing_date: '2099-01-01', status: 'ACTIVE', service: netflix },
];

const payments = [
  { id: 1, subscription_id: 1, amount: 186000, paid_at: '2026-10-05', method: 'E-wallet' },
  { id: 2, subscription_id: 1, amount: 186000, paid_at: '2026-11-05', method: 'E-wallet' },
];

const members = [
  { id: 1, group_id: 1, member_name: 'Rafi', contact: 'rafi@example.com', share_amount: 62000, dues_status: 'LUNAS', paid_at: '2026-11-04' },
  { id: 2, group_id: 1, member_name: 'Dimas', contact: '081234567890', share_amount: 62000, dues_status: 'BELUM_LUNAS', paid_at: null },
];

const groups = [
  { id: 1, owner_id: 2, service_id: 1, subscription_id: 1, name: 'Netflix Keluarga', total_cost: 186000, billing_cycle: 'BULANAN', due_day: 5, max_members: 3, service: netflix, members },
];

module.exports = { passwords, users, services, subscriptions, payments, members, groups };
